import { io as ioClient } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:5001';

async function testValidation() {
  console.log('Connecting test socket client...');
  const client = ioClient(BACKEND_URL, {
    query: { role: 'driver', driverId: 'validation_tester' }
  });

  client.on('connect', () => {
    console.log('Connected! Emitting bad ping (out of range latitude)...');
    
    // Out of range latitude: 120.0 (WGS-84 limit is 90.0)
    client.emit('driver_ping', {
      driverId: 'validation_tester',
      coordinates: [77.1025, 120.0],
      tripId: '6a3370eba77cb1f6ac9b7fc0'
    });
  });

  client.on('error', (err) => {
    console.log(`✓ Got expected socket error from server:`, err.message);
    client.disconnect();
    process.exit(0);
  });

  // Timeout failure
  setTimeout(() => {
    console.error('❌ Failed: Server did not return coordinate bounds validation error.');
    client.disconnect();
    process.exit(1);
  }, 4000);
}

testValidation();
