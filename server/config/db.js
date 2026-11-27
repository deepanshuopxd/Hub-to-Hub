const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      // directConnection allows transactions on a single-node replica set
      // started with: mongod --replSet rs0
      // If not running as a replica set, transactions will throw and fall
      // back gracefully \u2014 all other features work without a replica set.
    })
    console.log(`\u2705  MongoDB Connected: ${conn.connection.host}`)

    // Warn if not a replica set (transactions won't work without one)
    const adminDb = conn.connection.db.admin()
    try {
      const status = await adminDb.command({ isMaster: 1 })
      if (!status.setName) {
        console.warn('\u26a0\ufe0f  MongoDB is NOT running as a replica set.')
        console.warn('   Multi-document ACID transactions require a replica set.')
        console.warn('   Start MongoDB with: mongod --replSet rs0')
        console.warn('   Then initialise once: mongosh --eval "rs.initiate()"')
        console.warn('   Bookings will still work but without transaction atomicity.')
      } else {
        console.log(`\u2705  MongoDB Replica Set: ${status.setName} (transactions enabled)`)
      }
    } catch {
      // non-fatal \u2014 isMaster check failed, carry on
    }

    mongoose.connection.on('disconnected', () =>
      console.warn('\u26a0\ufe0f  MongoDB disconnected \u2014 retrying...')
    )
    mongoose.connection.on('reconnected', () =>
      console.log('\u2705  MongoDB reconnected')
    )
  } catch (err) {
    console.error('\u274c  MongoDB connection failed:', err.message)
    process.exit(1)
  }
}

module.exports = connectDB
