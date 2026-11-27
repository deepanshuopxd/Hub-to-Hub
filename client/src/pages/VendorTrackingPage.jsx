import { useEffect, useRef, useState, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Car, Navigation, MapPin, Radio, Search, ArrowRight,
  ShieldAlert, RefreshCw, MessageSquare, ExternalLink,
  ChevronRight, Phone, Compass, Info, Building2, User
} from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import api from '../services/api'
import Loader from '../components/ui/Loader'
import { formatINR } from '../utils/formatters'

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || ''

const VendorTrackingPage = () => {
  const [searchParams] = useSearchParams()
  const initialVehicleId = searchParams.get('vehicleId')
  const initialBookingId = searchParams.get('bookingId')

  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedVehicleId, setSelectedVehicleId] = useState(null)
  const [filter, setFilter] = useState('all') // 'all' | 'in_transit' | 'incoming' | 'relocated' | 'at_hub'
  const [search, setSearch] = useState('')
  const [mapReady, setMapReady] = useState(false)
  const [simProgress, setSimProgress] = useState(0)

  const mapContainer = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef({})
  const animFrame = useRef(null)
  const animStepRef = useRef(0)

  // ── Fetch Tracking Data ─────────────────────────────────────────────────────
  const loadFleetTracking = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/vehicles/vendor/tracking')
      setVehicles(data.vehicles || [])

      if (initialVehicleId) {
        setSelectedVehicleId(initialVehicleId)
      } else if (initialBookingId) {
        const found = (data.vehicles || []).find(v => v.activeBooking?._id === initialBookingId)
        if (found) setSelectedVehicleId(found._id)
      } else if (data.vehicles?.length > 0 && !selectedVehicleId) {
        // Prioritize in-transit or incoming vehicle
        const priority = data.vehicles.find(v => v.isIncoming || v.state === 'in_transit' || v.state === 'incoming_in_transit')
        setSelectedVehicleId(priority?._id || data.vehicles[0]._id)
      }
    } catch (err) {
      console.error('Failed to load fleet tracking:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadFleetTracking()
  }, [])

  // ── Initialize Map ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return

    mapRef.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [78.9629, 20.5937],
      zoom: 4.8,
      attributionControl: false,
    })

    mapRef.current.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')

    mapRef.current.on('load', () => {
      setMapReady(true)
    })

    return () => {
      cancelAnimationFrame(animFrame.current)
      Object.values(markersRef.current).forEach(m => m.remove())
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  // ── Filtered Vehicles ───────────────────────────────────────────────────────
  const filteredVehicles = useMemo(() => {
    return vehicles.filter(v => {
      const isInTransit = v.state === 'in_transit' || v.state === 'active' || v.state === 'incoming_in_transit'
      const isIncoming = v.isIncoming
      const isRelocated = v.state === 'relocated' || v.state === 'relocated_here'

      const matchesFilter =
        filter === 'all' ? true :
        filter === 'in_transit' ? isInTransit :
        filter === 'incoming' ? isIncoming :
        filter === 'relocated' ? isRelocated :
        filter === 'at_hub' ? (v.state === 'at_hub' || (v.isCurrentlyHere && !isInTransit)) : true

      const query = search.toLowerCase().trim()
      const matchesSearch = !query ||
        `${v.make} ${v.model} ${v.plateNumber} ${v.currentHub?.name} ${v.currentHub?.city} ${v.originalVendor?.serviceName || ''}`
          .toLowerCase().includes(query)

      return matchesFilter && matchesSearch
    })
  }, [vehicles, filter, search])

  const selectedVehicle = useMemo(() => {
    return vehicles.find(v => v._id === selectedVehicleId) || vehicles[0]
  }, [vehicles, selectedVehicleId])

  // ── Sync Markers on Map ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapReady || !mapRef.current) return

    // Clear previous markers
    Object.values(markersRef.current).forEach(m => m.remove())
    markersRef.current = {}

    vehicles.forEach(v => {
      const lng = v.displayCoords?.lng || v.currentHub?.lng
      const lat = v.displayCoords?.lat || v.currentHub?.lat
      if (!lng || !lat) return

      const isSelected = v._id === selectedVehicleId
      const isInTransit = v.state === 'in_transit' || v.state === 'active' || v.state === 'incoming_in_transit'
      const isIncoming = v.isIncoming
      const isRelocated = v.state === 'relocated' || v.state === 'relocated_here'

      const el = document.createElement('div')
      el.className = 'cursor-pointer group'
      el.style.cssText = `
        position: relative;
        width: ${isSelected ? '24px' : '18px'};
        height: ${isSelected ? '24px' : '18px'};
        transition: transform 0.2s;
      `

      const color = isIncoming ? '#F59E0B' : isInTransit ? '#E24B6A' : isRelocated ? '#38BDF8' : '#2EE6C7'
      const pulseColor = isIncoming ? 'rgba(245,158,11,0.4)' : isInTransit ? 'rgba(226,75,106,0.4)' : isRelocated ? 'rgba(56,189,248,0.3)' : 'rgba(46,230,199,0.3)'

      el.innerHTML = `
        <div style="
          position: absolute; inset: -4px; border-radius: 50%;
          background: ${pulseColor};
          animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
        "></div>
        <div style="
          position: relative; width: 100%; height: 100%; border-radius: 50%;
          background: ${color};
          border: 2px solid #0C141C;
          box-shadow: 0 0 12px ${color};
          display: flex; align-items: center; justify-content: center;
        ">
        </div>
      `

      const popup = new mapboxgl.Popup({ offset: 20, closeButton: false })
        .setHTML(`
          <div style="
            background: #0C141C; color: #E6F0F3; padding: 8px 12px;
            border: 1px solid rgba(46,230,199,0.3); font-family: monospace; font-size: 11px;
          ">
            <div style="font-weight: bold; color: ${color};">${v.make} ${v.model}</div>
            <div style="color: #7A8B96; margin-top: 2px;">${v.plateNumber}</div>
            <div style="margin-top: 4px; font-size: 10px;">
              ${isIncoming ? '🚀 Incoming Trip to Your Hub' :
                isInTransit ? '🚀 In Transit on Trip' :
                v.state === 'relocated_here' ? '📍 Relocated from: ' + (v.originalVendor?.serviceName || v.originalService) :
                isRelocated ? '📍 Relocated to: ' + v.currentHub?.city :
                '🟢 At: ' + v.currentHub?.name}
            </div>
          </div>
        `)

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(mapRef.current)

      el.addEventListener('click', () => {
        setSelectedVehicleId(v._id)
      })

      markersRef.current[v._id] = marker
    })
  }, [mapReady, vehicles, selectedVehicleId])

  // ── Handle Selected Vehicle & Route Drawing ─────────────────────────────────
  useEffect(() => {
    if (!mapReady || !mapRef.current || !selectedVehicle) return

    cancelAnimationFrame(animFrame.current)

    const map = mapRef.current
    const v = selectedVehicle
    const hasActiveBooking = v.activeBooking && (
      v.state === 'in_transit' || v.state === 'active' || v.state === 'incoming_in_transit'
    )

    // Clean up existing route layers
    if (map.getLayer('trip-route')) {
      map.removeLayer('trip-route')
      map.removeSource('trip-route')
    }

    if (hasActiveBooking) {
      const b = v.activeBooking
      const startCoords = [
        b.startHub?.lng || b.startHub?.coordinates?.lng || 72.87,
        b.startHub?.lat || b.startHub?.coordinates?.lat || 19.07,
      ]
      const endCoords = [
        b.endHub?.lng || b.endHub?.coordinates?.lng || 73.85,
        b.endHub?.lat || b.endHub?.coordinates?.lat || 18.52,
      ]

      map.addSource('trip-route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [startCoords, endCoords],
          },
        },
      })

      map.addLayer({
        id: 'trip-route',
        type: 'line',
        source: 'trip-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': v.isIncoming ? '#F59E0B' : '#2EE6C7',
          'line-width': 3,
          'line-opacity': 0.85,
          'line-dasharray': [2, 2],
        },
      })

      // Fit route bounds
      map.fitBounds([startCoords, endCoords], { padding: 90, maxZoom: 9 })

      // Animate simulated vehicle along route
      const STEPS = 300
      let step = animStepRef.current || 0

      const animateTrip = () => {
        step = (step + 1) % STEPS
        const t = step / STEPS
        const lng = startCoords[0] + (endCoords[0] - startCoords[0]) * t
        const lat = startCoords[1] + (endCoords[1] - startCoords[1]) * t
        const waveLng = lng + Math.sin(t * Math.PI * 3) * 0.04
        const waveLat = lat + Math.cos(t * Math.PI * 2) * 0.02

        const targetMarker = markersRef.current[v._id]
        if (targetMarker) {
          targetMarker.setLngLat([waveLng, waveLat])
        }

        setSimProgress(Math.round(t * 100))
        animStepRef.current = step
        animFrame.current = requestAnimationFrame(animateTrip)
      }

      animFrame.current = requestAnimationFrame(animateTrip)
    } else {
      // Stationed at hub — fly to vehicle
      const targetCoords = [
        v.displayCoords?.lng || v.currentHub?.lng || 78.96,
        v.displayCoords?.lat || v.currentHub?.lat || 20.59,
      ]
      map.flyTo({ center: targetCoords, zoom: 9, speed: 1.2 })
    }

    return () => cancelAnimationFrame(animFrame.current)
  }, [mapReady, selectedVehicle])

  const counts = useMemo(() => {
    return {
      all: vehicles.length,
      in_transit: vehicles.filter(v => v.state === 'in_transit' || v.state === 'active' || v.state === 'incoming_in_transit').length,
      incoming: vehicles.filter(v => v.isIncoming).length,
      relocated: vehicles.filter(v => v.state === 'relocated' || v.state === 'relocated_here').length,
      at_hub: vehicles.filter(v => v.state === 'at_hub' || (v.isCurrentlyHere && !v.activeBooking)).length,
    }
  }, [vehicles])

  return (
    <div className="space-y-6 animate-[fadeUp_0.4s_ease_forwards]">
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="section-eyebrow">Fleet Intelligence</span>
          <h1 className="font-display text-3xl sm:text-5xl text-brand-cream">
            Live <span className="text-brand-amber">Fleet Tracker</span>
          </h1>
          <p className="font-mono text-xs text-brand-muted mt-1">
            Real-time GPS movement, incoming en-route vehicles, and relocated car locations
          </p>
        </div>
        <button
          onClick={loadFleetTracking}
          disabled={loading}
          className="btn-outline flex items-center gap-2 self-start text-xs py-2 px-3"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh Fleet GPS
        </button>
      </div>

      {/* ── Metrics Bar ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { key: 'all', label: 'Total Fleet', count: counts.all, color: 'text-brand-cream', border: 'border-white/10' },
          { key: 'in_transit', label: 'On Trip (Live)', count: counts.in_transit, color: 'text-brand-red', border: 'border-brand-red/30' },
          { key: 'incoming', label: 'Incoming to Hub', count: counts.incoming, color: 'text-amber-400', border: 'border-amber-400/30' },
          { key: 'at_hub', label: 'At Your Hub', count: counts.at_hub, color: 'text-brand-amber', border: 'border-brand-amber/30' },
          { key: 'relocated', label: 'Relocated', count: counts.relocated, color: 'text-sky-400', border: 'border-sky-400/30' },
        ].map(({ key, label, count, color, border }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`card p-3 sm:p-4 border text-left transition-all ${border} ${
              filter === key ? 'bg-brand-mid/80 ring-1 ring-brand-amber' : 'bg-brand-mid/30 hover:bg-brand-mid/50'
            }`}
          >
            <div className={`font-display text-2xl sm:text-3xl ${color}`}>{count}</div>
            <div className="font-mono text-[10px] tracking-widest uppercase text-brand-muted mt-0.5">{label}</div>
          </button>
        ))}
      </div>

      {/* ── Main Tracking Workspace ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Map View (7 cols on lg) */}
        <div className="lg:col-span-7 flex flex-col space-y-3">
          <div className="relative border border-white/8 overflow-hidden rounded bg-brand-slate" style={{ height: '560px' }}>
            <div ref={mapContainer} className="w-full h-full" />

            {!mapReady && (
              <div className="absolute inset-0 bg-brand-black flex items-center justify-center">
                <Loader label="Initializing Fleet Map..." />
              </div>
            )}

            {!import.meta.env.VITE_MAPBOX_TOKEN && (
              <div className="absolute inset-0 flex items-center justify-center bg-brand-black/90">
                <div className="text-center p-6">
                  <p className="font-mono text-xs text-brand-amber mb-2">MAPBOX TOKEN REQUIRED</p>
                  <p className="text-brand-muted text-sm">Add VITE_MAPBOX_TOKEN to your .env file</p>
                </div>
              </div>
            )}

            {/* Map Overlay Badge */}
            {selectedVehicle && (
              <div className="absolute top-3 left-3 bg-brand-black/90 backdrop-blur-md border border-white/10 p-3 max-w-sm pointer-events-none rounded">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${
                    selectedVehicle.isIncoming ? 'bg-amber-400 animate-pulse' :
                    selectedVehicle.state === 'in_transit' ? 'bg-brand-red animate-pulse' :
                    selectedVehicle.state === 'relocated' || selectedVehicle.state === 'relocated_here' ? 'bg-sky-400' :
                    'bg-brand-amber'
                  }`} />
                  <span className="font-mono text-xs font-semibold text-brand-cream">
                    {selectedVehicle.make} {selectedVehicle.model} ({selectedVehicle.plateNumber})
                  </span>
                </div>

                {selectedVehicle.isIncoming && selectedVehicle.activeBooking && (
                  <p className="font-mono text-[10px] text-amber-300 mt-1">
                    Incoming: {selectedVehicle.activeBooking.startHub?.city} → {selectedVehicle.activeBooking.endHub?.city}
                    {simProgress > 0 && ` (${simProgress}%)`}
                  </p>
                )}
                {!selectedVehicle.isIncoming && selectedVehicle.activeBooking && (
                  <p className="font-mono text-[10px] text-brand-amber mt-1">
                    Route: {selectedVehicle.activeBooking.startHub?.city} → {selectedVehicle.activeBooking.endHub?.city}
                    {simProgress > 0 && ` (${simProgress}%)`}
                  </p>
                )}
                {selectedVehicle.state === 'relocated_here' && (
                  <p className="font-mono text-[10px] text-sky-300 mt-1">
                    Relocated from: {selectedVehicle.originalVendor?.serviceName || selectedVehicle.originalService}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Map Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 font-mono text-[11px] text-brand-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-amber inline-block" /> At Your Hub
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse inline-block" /> Incoming Trip
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-red animate-pulse inline-block" /> Outgoing Trip
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> Relocated
              </span>
            </div>
            <span>Auto-refreshing GPS</span>
          </div>
        </div>

        {/* Fleet List & Active Details (5 cols on lg) */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          {/* Search bar */}
          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search make, model, plate, or hub..."
              className="input-field pl-10 text-xs py-2.5"
            />
          </div>

          {/* Vehicles Scrollable List */}
          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {filteredVehicles.length === 0 ? (
              <div className="card p-8 border border-white/8 text-center">
                <Car size={32} className="text-brand-muted mx-auto mb-2 opacity-50" />
                <p className="text-brand-muted text-xs">No vehicles match this filter</p>
              </div>
            ) : (
              filteredVehicles.map(v => {
                const isSelected = v._id === selectedVehicleId
                const isInTransit = v.state === 'in_transit' || v.state === 'active' || v.state === 'incoming_in_transit'
                const isIncoming = v.isIncoming
                const isRelocated = v.state === 'relocated'
                const isRelocatedHere = v.state === 'relocated_here'

                return (
                  <div
                    key={v._id}
                    onClick={() => setSelectedVehicleId(v._id)}
                    className={`card p-3.5 border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-brand-amber/50 bg-brand-amber/5 shadow-lg'
                        : 'border-white/8 hover:border-white/20 bg-brand-mid/30 hover:bg-brand-mid/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {v.images?.[0] ? (
                          <img
                            src={v.images[0]}
                            alt={v.model}
                            className="w-12 h-10 object-cover rounded border border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-10 bg-brand-mid flex items-center justify-center rounded border border-white/10 shrink-0">
                            <Car size={16} className="text-brand-muted" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium text-brand-cream truncate">
                            {v.make} {v.model} <span className="text-brand-muted text-xs font-mono">({v.year})</span>
                          </h4>
                          <p className="font-mono text-[11px] text-brand-muted truncate">{v.plateNumber}</p>
                        </div>
                      </div>

                      {/* Status Tag */}
                      <div className="shrink-0 text-right">
                        {isIncoming ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-400 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> INCOMING TRIP
                          </span>
                        ) : isInTransit ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-brand-red bg-brand-red/10 border border-brand-red/30 px-2 py-0.5 rounded font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" /> ON TRIP
                          </span>
                        ) : isRelocatedHere ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-teal-300 bg-teal-300/10 border border-teal-300/30 px-2 py-0.5 rounded font-medium">
                            RELOCATED HERE
                          </span>
                        ) : isRelocated ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-sky-400 bg-sky-400/10 border border-sky-400/30 px-2 py-0.5 rounded font-medium">
                            RELOCATED AWAY
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-brand-amber bg-brand-amber/10 border border-brand-amber/30 px-2 py-0.5 rounded font-medium">
                            AT MY HUB
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Location detail */}
                    <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between font-mono text-[11px] text-brand-muted">
                      <div className="flex items-center gap-1 truncate max-w-[240px]">
                        <MapPin size={11} className={isIncoming ? 'text-amber-400' : isRelocated ? 'text-sky-400' : 'text-brand-amber'} />
                        <span className="truncate">
                          {isIncoming && v.activeBooking
                            ? `Incoming: ${v.activeBooking.startHub?.city} → Your Hub`
                            : isInTransit && v.activeBooking
                            ? `Trip: ${v.activeBooking.startHub?.city} → ${v.activeBooking.endHub?.city}`
                            : isRelocatedHere
                            ? `Stationed at Your Hub`
                            : isRelocated
                            ? `Stationed at: ${v.currentHub?.name || v.currentHub?.city}`
                            : `At: ${v.currentHub?.name}`}
                        </span>
                      </div>
                      <span className="text-brand-amber text-[10px] flex items-center gap-0.5">
                        Focus <ChevronRight size={12} />
                      </span>
                    </div>

                    {/* Original Vendor Details (when relocated or incoming) */}
                    {(isRelocatedHere || isIncoming) && v.originalVendor && (
                      <div className="mt-2 p-2 bg-sky-500/5 border border-sky-500/20 rounded font-mono text-[10px] space-y-0.5">
                        <div className="flex items-center justify-between text-sky-400 font-medium">
                          <span>Original Vendor: {v.originalVendor.serviceName}</span>
                          <span className="text-[9px] text-brand-muted">{v.originalVendor.city}</span>
                        </div>
                        <div className="text-brand-muted flex items-center justify-between">
                          <span>Owner: {v.originalVendor.name}</span>
                          {v.originalVendor.phone && <span>📞 {v.originalVendor.phone}</span>}
                        </div>
                      </div>
                    )}

                    {/* In-transit trip details */}
                    {isInTransit && v.activeBooking && (
                      <div className={`mt-2 p-2 rounded text-xs space-y-1 ${
                        isIncoming ? 'bg-amber-500/10 border border-amber-500/30' : 'bg-brand-black/40 border border-brand-red/20'
                      }`}>
                        <div className="flex justify-between font-mono text-[10px] text-brand-muted">
                          <span>Customer: {v.activeBooking.user?.name}</span>
                          {v.activeBooking.user?.phone && <span>📞 {v.activeBooking.user?.phone}</span>}
                        </div>
                        <div className="flex justify-between items-center text-[10px] font-mono text-brand-amber pt-1">
                          <span>{isIncoming ? 'Incoming Trip Journey' : 'Live Journey'}</span>
                          <span>{simProgress}% Complete</span>
                        </div>
                        <div className="w-full h-1 bg-brand-mid rounded overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${isIncoming ? 'bg-amber-400' : 'bg-brand-amber'}`}
                            style={{ width: `${simProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

          {/* Quick link to fleet */}
          <div className="pt-2">
            <Link to="/vendor/fleet" className="btn-outline w-full text-center text-xs flex items-center justify-center gap-2 py-2">
              <Car size={13} /> View Full Fleet Inventory & Pricing
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default VendorTrackingPage
