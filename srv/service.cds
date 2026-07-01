using nwproductsdata.db as db from '../db/schema';

service BookingService {
  entity Bookings as projection on db.Bookings;
}
