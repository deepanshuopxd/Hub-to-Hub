const Vehicle = require('../models/Vehicle.model')
const Booking = require('../models/Booking.model')

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

// GET /api/vehicles
const getAllVehicles = asyncHandler(async (req, res) => {
  const { hub, category, minPrice, maxPrice, available = 'true', vendorId } = req.query
  const filter = { isActive: true }
  if (available === 'true') filter.isAvailable = true
  if (hub)      filter['currentHub.city'] = { $regex: hub, $options: 'i' }
  if (category) filter.category = category
  if (vendorId) {
    // Only return vehicles currently stationed at this vendor's rental hub.
    // When a vehicle is dropped off at another hub, it leaves the source vendor's inventory.
    filter['currentHub.vendorId'] = vendorId
  }
  if (minPrice || maxPrice) {
    filter.pricePerDay = {}
    if (minPrice) filter.pricePerDay.$gte = Number(minPrice)
    if (maxPrice) filter.pricePerDay.$lte = Number(maxPrice)
  }
  const vehicles = await Vehicle.find(filter)
    .populate('owner', 'name phone rentalService')
    .sort({ pricePerDay: 1 })
    .lean()
  res.status(200).json({ count: vehicles.length, vehicles })
})

// GET /api/vehicles/vendor/my-fleet
// Returns:
//   1. Vehicles originally registered by this vendor (homeService.vendorId)
//   2. Vehicles currently AT this vendor's hub (currentHub.vendorId) ── relocated vehicles
// Both sets shown so vendor knows what's on their lot
// GET /api/vehicles/vendor/my-fleet
// Returns:
//   1. Vehicles originally registered by this vendor (homeService.vendorId / owner)
//   2. Vehicles currently stationed AT this vendor's hub (currentHub.vendorId) — relocated vehicles
//   3. Vehicles currently IN TRANSIT towards this vendor's hub (incoming vehicles)
const getVendorFleet = asyncHandler(async (req, res) => {
  const vendorId = req.user._id

  // Find incoming vehicles en route to this vendor's hub
  const incomingVehicleIds = await Booking.find({
    endVendor: vendorId,
    status: { $in: ['awaiting_destination_vendor', 'active', 'in_transit', 'dropped_at_destination'] },
  }).distinct('vehicle')

  const vehicles = await Vehicle.find({
    isActive: true,
    $or: [
      { owner:                  vendorId },
      { 'homeService.vendorId': vendorId },
      { 'currentHub.vendorId':  vendorId },
      { _id:                    { $in: incomingVehicleIds } },
    ],
  })
  .populate('owner', 'name email phone rentalService')
  .sort({ createdAt: -1 })
  .lean()

  // Deduplicate by _id
  const seen = new Set()
  const unique = vehicles.filter(v => {
    if (seen.has(v._id.toString())) return false
    seen.add(v._id.toString())
    return true
  })

  const withStats = await Promise.all(
    unique.map(async (v) => {
      const [activeBooking, activeCount, revenueResult] = await Promise.all([
        Booking.findOne({
          vehicle: v._id,
          status: { $in: ['pending', 'awaiting_destination_vendor', 'active', 'in_transit', 'dropped_at_destination', 'completed_by_destination'] },
        })
        .populate('user', 'name phone')
        .populate('startVendor', 'name rentalService phone')
        .populate('endVendor', 'name rentalService phone')
        .sort({ createdAt: -1 })
        .lean(),

        Booking.countDocuments({
          vehicle:     v._id,
          startVendor: vendorId,
          status:      { $in: ['pending','awaiting_destination_vendor','active','in_transit','dropped_at_destination','completed_by_destination'] },
        }),
        Booking.aggregate([
          { $match: { vehicle: v._id, startVendor: vendorId, status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$rentalCost' } } },
        ]),
      ])

      const isOriginallyMine = v.owner?._id?.toString() === vendorId.toString() ||
                               v.owner?.toString() === vendorId.toString() ||
                               v.homeService?.vendorId?.toString() === vendorId.toString()

      const isCurrentlyHere  = v.currentHub?.vendorId?.toString() === vendorId.toString()

      const isIncoming = activeBooking?.endVendor?._id?.toString() === vendorId.toString() ||
                         activeBooking?.endVendor?.toString() === vendorId.toString()

      const isOutgoing = activeBooking?.startVendor?._id?.toString() === vendorId.toString() ||
                         activeBooking?.startVendor?.toString() === vendorId.toString()

      const originalVendor = {
        id:          v.owner?._id || v.homeService?.vendorId,
        name:        v.owner?.name || 'Original Vendor',
        serviceName: v.owner?.rentalService?.name || v.homeService?.name || 'Original Service',
        city:        v.owner?.rentalService?.city || v.homeService?.city || v.currentHub?.city || 'Unknown',
        phone:       v.owner?.phone || '',
        email:       v.owner?.email || '',
      }

      return {
        ...v,
        activeBookings:   activeCount,
        activeBooking,
        totalRevenue:     revenueResult[0]?.total || 0,
        isOriginallyMine,
        isCurrentlyHere,
        isIncoming,
        isOutgoing,
        originalService: v.homeService?.name || v.owner?.rentalService?.name || 'Unknown',
        originalVendor,
      }
    })
  )

  res.status(200).json({ count: withStats.length, vehicles: withStats })
})

// GET /api/vehicles/hubs
const getAvailableHubs = asyncHandler(async (req, res) => {
  const hubs = await Vehicle.aggregate([
    { $match: { isAvailable: true, isActive: true } },
    {
      $group: {
        _id:          '$currentHub.name',
        name:         { $first: '$currentHub.name' },
        city:         { $first: '$currentHub.city' },
        lat:          { $first: '$currentHub.lat' },
        lng:          { $first: '$currentHub.lng' },
        vehicleCount: { $sum: 1 },
        minPrice:     { $min: '$pricePerDay' },
        categories:   { $addToSet: '$category' },
      },
    },
    { $sort: { vehicleCount: -1 } },
  ])
  res.status(200).json({ count: hubs.length, hubs })
})

// GET /api/vehicles/:id
const getVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id)
    .populate('owner', 'name phone homeHub')
  if (!vehicle || !vehicle.isActive) {
    return res.status(404).json({ message: 'Vehicle not found' })
  }
  res.status(200).json({ vehicle })
})

// POST /api/vehicles
const createVehicle = asyncHandler(async (req, res) => {
  const {
    make, model, year, plateNumber, pricePerDay,
    category, description, currentHub, homeService, securityDeposit,
  } = req.body

  if (!make || !model || !year || !plateNumber || !pricePerDay) {
    return res.status(400).json({
      message: 'make, model, year, plateNumber and pricePerDay are all required',
    })
  }

  // currentHub ── from vendor's rental service (sent as JSON string)
  let hub = null
  if (currentHub) {
    try {
      hub = typeof currentHub === 'string' ? JSON.parse(currentHub) : currentHub
    } catch {
      hub = { name: currentHub, city: 'Unknown', lat: 0, lng: 0 }
    }
  }

  // Fallback: build hub from vendor's rentalService if not sent
  if (!hub || !hub.name) {
    const vendor = await require('../models/User.model').findById(req.user._id).select('rentalService')
    if (vendor?.rentalService?.name) {
      hub = {
        name:          vendor.rentalService.name,
        city:          vendor.rentalService.city,
        address:       vendor.rentalService.address || '',
        lat:           vendor.rentalService.lat  || 0,
        lng:           vendor.rentalService.lng  || 0,
        vendorId:      req.user._id,
        rentalService: vendor.rentalService.name,
      }
    } else {
      return res.status(400).json({ message: 'currentHub required ── complete rental service registration first' })
    }
  }

  // homeService ── which vendor registered this vehicle
  let parsedHomeService = null
  if (homeService) {
    try {
      parsedHomeService = typeof homeService === 'string' ? JSON.parse(homeService) : homeService
    } catch { parsedHomeService = null }
  }
  if (!parsedHomeService) {
    const vendor = await require('../models/User.model').findById(req.user._id).select('rentalService')
    parsedHomeService = {
      vendorId: req.user._id,
      name:     vendor?.rentalService?.name || '',
      city:     vendor?.rentalService?.city || '',
      address:  vendor?.rentalService?.address || '',
      lat:      vendor?.rentalService?.lat || 0,
      lng:      vendor?.rentalService?.lng || 0,
    }
  }

  const images = req.files?.length > 0 ? req.files.map(f => f.path) : []

  const vehicle = await Vehicle.create({
    make:            make.trim(),
    model:           model.trim(),
    year:            Number(year),
    plateNumber:     plateNumber.trim().toUpperCase(),
    pricePerDay:     Number(pricePerDay),
    securityDeposit: securityDeposit ? Number(securityDeposit) : 2000,
    category:        category || 'sedan',
    description:     description?.trim(),
    currentHub:      hub,
    homeService:     parsedHomeService,
    images,
    owner:           req.user._id,
    hubHistory:      [{ hub, arrivedAt: new Date() }],
  })

  res.status(201).json({ message: 'Vehicle added to fleet', vehicle })
})

// PUT /api/vehicles/:id
const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id)
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' })
  if (vehicle.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorised' })
  }

  // All editable fields including plateNumber
  const editable = ['make', 'model', 'year', 'plateNumber', 'pricePerDay', 'securityDeposit', 'category', 'description', 'isAvailable']
  editable.forEach(f => {
    if (req.body[f] !== undefined) vehicle[f] = req.body[f]
  })

  // Parse currentHub from JSON string (sent as FormData)
  if (req.body.currentHub) {
    try {
      vehicle.currentHub = typeof req.body.currentHub === 'string'
        ? JSON.parse(req.body.currentHub)
        : req.body.currentHub
    } catch {
      return res.status(400).json({ message: 'Invalid currentHub format' })
    }
  }

  // Replace images only if new ones uploaded
  if (req.files?.length > 0) {
    vehicle.images = req.files.map(f => f.path)
  }

  await vehicle.save()
  res.status(200).json({ message: 'Vehicle updated', vehicle })
})

// PATCH /api/vehicles/:id/availability
const toggleAvailability = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id)
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' })
  if (vehicle.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorised' })
  }
  vehicle.isAvailable = req.body.isAvailable ?? !vehicle.isAvailable
  await vehicle.save()
  res.status(200).json({ message: 'Availability updated', isAvailable: vehicle.isAvailable })
})

// DELETE /api/vehicles/:id
const deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id)
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' })
  if (vehicle.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorised' })
  }
  const activeBooking = await Booking.findOne({
    vehicle: req.params.id,
    status:  { $in: ['pending', 'active', 'in_transit'] },
  })
  if (activeBooking) {
    return res.status(400).json({ message: 'Cannot delete vehicle with active bookings' })
  }
  vehicle.isActive = false
  await vehicle.save()
  res.status(200).json({ message: 'Vehicle removed from fleet' })
})

// GET /api/vehicles/vendor/tracking
// Returns all vehicles associated with this vendor (owned or stationed) with live GPS / trip tracking details
// GET /api/vehicles/vendor/tracking
// Returns all vehicles associated with this vendor (owned, stationed, or incoming in transit)
const getVendorFleetTracking = asyncHandler(async (req, res) => {
  const vendorId = req.user._id

  // Find incoming vehicles actively en route to this vendor's hub
  const incomingVehicleIds = await Booking.find({
    endVendor: vendorId,
    status: { $in: ['awaiting_destination_vendor', 'active', 'in_transit', 'dropped_at_destination'] },
  }).distinct('vehicle')

  const vehicles = await Vehicle.find({
    isActive: true,
    $or: [
      { owner:                  vendorId },
      { 'homeService.vendorId': vendorId },
      { 'currentHub.vendorId':  vendorId },
      { _id:                    { $in: incomingVehicleIds } },
    ],
  })
  .populate('owner', 'name email phone rentalService')
  .sort({ createdAt: -1 })
  .lean()

  const seen = new Set()
  const unique = vehicles.filter(v => {
    const id = v._id.toString()
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })

  const enriched = await Promise.all(
    unique.map(async (v) => {
      const activeBooking = await Booking.findOne({
        vehicle: v._id,
        status: { $in: ['active', 'in_transit', 'dropped_at_destination', 'awaiting_destination_vendor'] },
      })
      .populate('user', 'name phone email')
      .populate('startVendor', 'name rentalService phone')
      .populate('endVendor', 'name rentalService phone')
      .sort({ createdAt: -1 })
      .lean()

      const isOriginallyMine = v.owner?._id?.toString() === vendorId.toString() ||
                               v.owner?.toString() === vendorId.toString() ||
                               v.homeService?.vendorId?.toString() === vendorId.toString()

      const isCurrentlyHere  = v.currentHub?.vendorId?.toString() === vendorId.toString()

      const isIncoming = activeBooking?.endVendor?._id?.toString() === vendorId.toString() ||
                         activeBooking?.endVendor?.toString() === vendorId.toString()

      const isOutgoing = activeBooking?.startVendor?._id?.toString() === vendorId.toString() ||
                         activeBooking?.startVendor?.toString() === vendorId.toString()

      let state = 'at_hub'
      if (activeBooking?.status === 'in_transit' || activeBooking?.status === 'active') {
        state = isIncoming ? 'incoming_in_transit' : 'in_transit'
      } else if (activeBooking?.status === 'dropped_at_destination') {
        state = isIncoming ? 'dropped_at_destination' : 'dropped_at_destination'
      } else if (!isCurrentlyHere && isOriginallyMine) {
        state = 'relocated' // Relocated away to another hub
      } else if (isCurrentlyHere && !isOriginallyMine) {
        state = 'relocated_here' // Relocated here from original vendor
      }

      let displayCoords = {
        lat: v.currentHub?.lat || 20.5937,
        lng: v.currentHub?.lng || 78.9629,
        label: v.currentHub?.name || v.currentHub?.city || 'Stationed Hub',
      }

      if (v.lastKnownPosition?.lat && v.lastKnownPosition?.lng) {
        displayCoords = {
          lat: v.lastKnownPosition.lat,
          lng: v.lastKnownPosition.lng,
          label: 'Live GPS',
        }
      }

      const originalVendor = {
        id:          v.owner?._id || v.homeService?.vendorId,
        name:        v.owner?.name || 'Original Vendor',
        serviceName: v.owner?.rentalService?.name || v.homeService?.name || 'Original Service',
        city:        v.owner?.rentalService?.city || v.homeService?.city || v.currentHub?.city || 'Unknown',
        phone:       v.owner?.phone || '',
        email:       v.owner?.email || '',
      }

      return {
        ...v,
        state,
        isOriginallyMine,
        isCurrentlyHere,
        isIncoming,
        isOutgoing,
        originalService: v.homeService?.name || v.owner?.rentalService?.name || 'Unknown',
        originalVendor,
        activeBooking,
        displayCoords,
      }
    })
  )

  res.status(200).json({ count: enriched.length, vehicles: enriched })
})

module.exports = {
  getAllVehicles, getVendorFleet, getAvailableHubs,
  getVehicleById, createVehicle, updateVehicle,
  toggleAvailability, deleteVehicle, getVendorFleetTracking,
}