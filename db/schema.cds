namespace nwproductsdata.db;

using { cuid, managed } from '@sap/cds/common';

entity Bookings : cuid, managed {
  roomType    : String(20);
  date        : Date;
  startTime   : String(10);
  endTime     : String(10);
  title       : String(100);
  description : String(500);
  persons     : Integer;
  status      : String(20) default 'NEW';
  currentStage: String(20) default 'HOD';
  assignedAdmin : String(100);
  createdBy   : String(100);
}
