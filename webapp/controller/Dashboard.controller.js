sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/core/Fragment"
], function (Controller, JSONModel, MessageToast, MessageBox, Fragment) {
    "use strict";

    return Controller.extend("sumit.controller.Dashboard", {

        // ✅ INIT
        onInit: function () {

        const oModel = new JSONModel({
            startDate: new Date(),
            bookings: [],
            selectedRoomType: "",

            // ✅ NEW: room master
            rooms: {
                MEETING: [
                    { key: "M1", text: "Meeting Room 1" },
                    { key: "M2", text: "Meeting Room 2" }
                ],
                CONFERENCE: [
                    { key: "C1", text: "Conference Room 1" },
                    { key: "C2", text: "Conference Room 2" }
                ]
            },

            booking: {}
        });

            this.getView().setModel(oModel);
        },
        _updateCalendarDates: function () {

            const oModel = this.getView().getModel();
            const aBookings = oModel.getProperty("/bookings");

            const oGrouped = {};

            // ✅ Group bookings by date
            aBookings.forEach(b => {

                const key = new Date(b.date).toDateString();

                if (!oGrouped[key]) {
                    oGrouped[key] = [];
                }

                oGrouped[key].push(b);
            });

            const aCalendarDates = [];

            // ✅ Decide final status for each date
            Object.keys(oGrouped).forEach(key => {

                const aBookingsForDate = oGrouped[key];

                const sFinalStatus = this._getPriorityStatusForDate(aBookingsForDate);

                    // ✅ Build tooltip text
                    let sTooltip = aBookingsForDate.length + " booking(s)\n";

                    aBookingsForDate.sort((a, b) => (a.startTime || "").localeCompare(b.startTime || "")).forEach(b => {
                        sTooltip += (b.startTime || "") + "-" + (b.endTime || "") + " | " + b.status + "\n";
                    });

                    aCalendarDates.push({
                        date: aBookingsForDate[0].date,
                        type: this._getTypeByStatus(sFinalStatus),
                        tooltip: sTooltip   // ✅ NEW
                    });

            });

            oModel.setProperty("/calendarDates", aCalendarDates);
        },
        onDateSelect: function (oEvent) {

                // ✅ STEP 1: Check Room Type selection
            const oRoomType = this.byId("roomType");
            const sRoomType = oRoomType.getSelectedKey();

            if (!sRoomType) {

                // ✅ Show validation
                oRoomType.setValueState("Error");
                oRoomType.setValueStateText("Room Type is required");

                // ✅ Show user message
                sap.m.MessageToast.show("Please select Room Type first");

                return; // ❌ STOP dialog from opening
            }

            // ✅ Reset validation if valid
            oRoomType.setValueState("None");

            const aSelectedDates = oEvent.getSource().getSelectedDates();

            if (aSelectedDates.length > 0) {

                const oSelectedDate = aSelectedDates[0].getStartDate();

                const oModel = this.getView().getModel();
                oModel.setProperty("/booking/date", oSelectedDate);

                const aBookings = oModel.getProperty("/bookings");

                const aMatches = aBookings.filter(b =>
                    new Date(b.date).toDateString() === oSelectedDate.toDateString()
                );
                const aSortedMatches = [...aMatches].sort((a, b) =>
                    (a.startTime || "").localeCompare(b.startTime || "")
                );

                // ✅ IF BOOKINGS EXIST → ONLY SHOW POPOVER
                    if (aMatches.length > 0) {

                        if (!this._oPopover) {

                            Fragment.load({
                                id: this.getView().getId(),
                                name: "sumit.view.BookingPopover",
                                controller: this
                            }).then(function (oPopover) {

                                this._oPopover = oPopover;
                                this.getView().addDependent(this._oPopover);

                                const oTempModel = new JSONModel(aSortedMatches);
                                this._oPopover.setModel(oTempModel);

                                const oDomRef = oEvent.getParameter("domRef");

                                if (oDomRef) {
                                    this._oPopover.openBy(oDomRef);
                                } else {
                                    this._oPopover.openBy(oEvent.getSource()); // fallback
                                }

                            }.bind(this));

                        } else {

                            const oTempModel = new JSONModel(aSortedMatches);
                            this._oPopover.setModel(oTempModel);

                            const oDomRef = oEvent.getParameter("domRef");

                                if (oDomRef) {
                                    this._oPopover.openBy(oDomRef);
                                } else {
                                    this._oPopover.openBy(oEvent.getSource()); // fallback
                                }
                        }

                        return;
                    }

                // ✅ NO BOOKINGS → OPEN DIALOG
                if (!this._oDialog) {
                    this._oDialog = sap.ui.xmlfragment(
                        "bookingDialog",
                        "sumit.view.BookingDialog",
                        this
                    );
                    this.getView().addDependent(this._oDialog);
                }
                oModel.setProperty("/booking", {
                    date: oSelectedDate,
                    roomType: sRoomType,
                    startTime: "",
                    endTime: "",
                    description: "",
                    persons: ""
                });

                this._oDialog.open();
            }
        },
        onEditBooking: function (oEvent) {

            const oContext = oEvent.getSource().getBindingContext();
            const oBooking = oContext.getObject();

            // ✅ store current booking
            this._editingBooking = oBooking;

            if (!this._oDialog) {
                this._oDialog = sap.ui.xmlfragment(
                    "bookingDialog",
                    "sumit.view.BookingDialog",
                    this
                );
                this.getView().addDependent(this._oDialog);
            }

            // ✅ prefill dialog
            setTimeout(() => {
                Fragment.byId("bookingDialog", "dlgRoomType").setSelectedKey(oBooking.roomType);
                Fragment.byId("bookingDialog", "dlgTitle").setValue(oBooking.title);
                Fragment.byId("bookingDialog", "dlgDesc").setValue(oBooking.description);
                Fragment.byId("bookingDialog", "dlgTime").setValue(oBooking.time || "");
            }, 100);

            this._oDialog.open();
        },
        _getStatusState: function (sStatus) {
            switch (sStatus) {
                case "NEW":
                    return "Warning";
                case "APPROVED":
                    return "Success";
                case "REJECTED":
                    return "Error";
                case "CANCELLED":
                    return "None";
                default:
                    return "None";
            }
        },
        _getStatusIcon: function (sStatus) {
            switch (sStatus) {
                case "NEW":
                    return "sap-icon://pending";
                case "APPROVED":
                    return "sap-icon://accept";
                case "REJECTED":
                    return "sap-icon://decline";
                case "CANCELLED":
                    return "sap-icon://cancel";
                default:
                    return "";
            }
        },
        _getStatusColor: function (sStatus) {
            switch (sStatus) {
                case "NEW":
                    return "#f0ab00"; // yellow
                case "APPROVED":
                    return "#107e3e"; // green
                case "REJECTED":
                    return "#bb0000"; // red
                case "CANCELLED":
                    return "#6a6d70"; // grey
                default:
                    return "#000000";
            }
        },

        onClosePopover: function () {
            this._oPopover.close();
        },

        // ✅ CANCEL
        onCancelDialog: function () {
            if (this._oDialog) {
                this._oDialog.close();
            }
        },
        onCancelSingleBooking: function (oEvent) {

            const oContext = oEvent.getSource().getBindingContext();

            if (!oContext) {
                return;
            }

            const oSelectedBooking = oContext.getObject();

            const oModel = this.getView().getModel();
            const aAllBookings = oModel.getProperty("/bookings");

            const index = aAllBookings.findIndex(b => b.id === oSelectedBooking.id);

            if (index !== -1) {
                aAllBookings[index].status = "CANCELLED";
                aAllBookings[index].type = this._getTypeByStatus("CANCELLED");
            }

            oModel.setProperty("/bookings", [...aAllBookings]);
            this._updateCalendarDates();
        },

        // ✅ SUBMIT
            onSubmitBooking: function () {

                console.log("Submit clicked");

                const oModel = this.getView().getModel();
                const oBookingData = oModel.getProperty("/booking") || {};

                console.log("Booking Data:", oBookingData);

                const sRoomType = oBookingData.roomType;
                const sDate = oBookingData.date;
                const sStartTime = oBookingData.startTime;
                const sEndTime = oBookingData.endTime;
                const sDesc = oBookingData.description || "";
                const sPersons = oBookingData.persons || "";

                // ✅ GET CONTROL (for validation UI)
                const oRoomType = sap.ui.core.Fragment.byId(
                    this.getView().getId(),
                    "dlgRoomType"
                );

                // ✅ VALIDATION 1: Room Type
                if (!sRoomType) {
                    if (oRoomType) {
                        oRoomType.setValueState("Error");
                        oRoomType.setValueStateText("Room Type is required");
                    }
                    sap.m.MessageToast.show("Room Type is required");
                    return;
                }

                // ✅ VALIDATION 2: Date
                if (!sDate) {
                    sap.m.MessageToast.show("Date is required");
                    return;
                }
                // ✅ VALIDATION 3: Past date check
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const bookingDate = new Date(sDate);
                bookingDate.setHours(0, 0, 0, 0);

                if (bookingDate < today) {
                    sap.m.MessageToast.show("Cannot book for past dates");
                    return;
                }
                // ✅ VALIDATION 4: Past time (only for today)
                const now = new Date();

                if (bookingDate.getTime() === today.getTime()) {

                    const currentMinutes = now.getHours() * 60 + now.getMinutes();
                    const startMinutes = toMinutes(sStartTime);

                    if (startMinutes < currentMinutes) {
                        sap.m.MessageToast.show("Cannot book for past time");
                        return;
                    }
                }
                // ✅ VALIDATION 3: Time
                if (!sStartTime || !sEndTime) {
                    sap.m.MessageToast.show("Start and End time are required");
                    return;
                }

                // ✅ VALIDATION 4: Time logic
                const toMinutes = (timeStr) => {

                    const oDate = new Date(`1970-01-01T${timeStr}`);

                    if (!isNaN(oDate)) {
                        return oDate.getHours() * 60 + oDate.getMinutes();
                    }

                    // fallback
                    const parts = timeStr.split(":");
                    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
                };

                if (toMinutes(sStartTime) >= toMinutes(sEndTime)) {
                    sap.m.MessageToast.show("End time must be greater than Start time");
                    return;
                }
                


                // ✅ RESET ROOM FIELD ERROR
                if (oRoomType) {
                    oRoomType.setValueState("None");
                }

                const aBookings = oModel.getProperty("/bookings") || [];

                // ✅ BUILD BOOKING OBJECT
                const oBooking = {
                    id: Date.now().toString(),

                    roomType: sRoomType,
                    date: sDate,

                    startTime: sStartTime,
                    endTime: sEndTime,

                    title: "Booking",
                    description: sDesc,
                    persons: sPersons,

                    status: "NEW",
                    type: this._getTypeByStatus("NEW"),

                    createdBy: "CURRENT_USER",
                    createdOn: new Date().toISOString()
                };

                // ✅ TIME CONFLICT CHECK
                const bConflict = this._isTimeConflict(oBooking, aBookings);

                if (bConflict) {
                    sap.m.MessageBox.error("This room is already booked for the selected time.");
                    return;
                }

                // ✅ EDIT MODE
                if (this._editingBooking) {

                    const index = aBookings.findIndex(b => b.id === this._editingBooking.id);

                    if (index !== -1) {
                        aBookings[index] = { ...aBookings[index], ...oBooking };
                    }

                    this._editingBooking = null;

                    sap.m.MessageToast.show("Booking Updated");

                } else {

                    // ✅ CREATE MODE
                    aBookings.push(oBooking);

                    sap.m.MessageToast.show("Booking Created");
                }

                // ✅ UPDATE MODEL
                oModel.setProperty("/bookings", [...aBookings]);

                // ✅ RESET FORM (IMPORTANT)
                oModel.setProperty("/booking", {});

                // ✅ REFRESH CALENDAR
                this._updateCalendarDates();

                // ✅ CLOSE DIALOG
                this._oDialog.close();
            },

            _isTimeConflict: function (newBooking, allBookings) {

                // ✅ helper: convert "HH:mm" or locale time to minutes
                const toMinutes = (timeStr) => {

                    if (!timeStr) return 0;

                    // Handle "2:30 PM" format safely
                    const oDate = new Date(`1970-01-01T${timeStr}`);

                    if (!isNaN(oDate)) {
                        return oDate.getHours() * 60 + oDate.getMinutes();
                    }

                    // Fallback for "HH:mm"
                    const parts = timeStr.split(":");
                    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
                };

                return allBookings.some(existing => {

                    // ✅ Skip different room or date
                    if (
                        existing.roomType !== newBooking.roomType ||
                        new Date(existing.date).toDateString() !== new Date(newBooking.date).toDateString()
                    ) {
                        return false;
                    }

                    const existingStart = toMinutes(existing.startTime);
                    const existingEnd   = toMinutes(existing.endTime);

                    const newStart = toMinutes(newBooking.startTime);
                    const newEnd   = toMinutes(newBooking.endTime);

                    // ✅ Correct overlap condition
                    return (existingStart < newEnd && existingEnd > newStart);
                });
            },

        // ✅ FILTER VALIDATION
        onRoomTypeChange: function (oEvent) {

            const sKey = oEvent.getSource().getSelectedKey();
            const oModel = this.getView().getModel();

            // ✅ validation (keep)
            if (!sKey) {
                oEvent.getSource().setValueState("Error");
            } else {
                oEvent.getSource().setValueState("None");
            }

            // ✅ store type
            oModel.setProperty("/selectedRoomType", sKey);

            // ✅ new: update room list
            const aRooms =
                sKey === "MEETING"
                    ? oModel.getProperty("/rooms/MEETING")
                    : oModel.getProperty("/rooms/CONFERENCE");

            oModel.setProperty("/selectedRooms", aRooms);
        },

        // ✅ FILTER BUTTON
        onFilterPress: function () {
            const oRoomType = this.byId("roomType");
            const sRoomType = oRoomType.getSelectedKey();

            if (!sRoomType) {
                oRoomType.setValueState("Error");
                oRoomType.setValueStateText("Room Type is required");
                MessageToast.show("Please select Room Type");
                return;
            }

            oRoomType.setValueState("None");

            MessageToast.show("Filter applied: " + sRoomType);
        },
        _getTypeByStatus: function (sStatus) {
            switch (sStatus) {
                case "NEW":
                    return "Type01";   // Yellow
                case "APPROVED":
                    return "Type10";   // Green
                case "REJECTED":
                    return "Type06";   // Red
                case "CANCELLED":
                    return "Type05";   // Pink
                default:
                    return "Type01";
            }
        },
        _getPriorityStatusForDate: function (aBookingsForDate) {

            if (aBookingsForDate.some(b => b.status === "APPROVED")) {
                return "APPROVED";
            }

            if (aBookingsForDate.some(b => b.status === "NEW")) {
                return "NEW";
            }

            if (aBookingsForDate.some(b => b.status === "REJECTED")) {
                return "REJECTED";
            }

            return "CANCELLED";
        },
        
        formatDate: function (sDate) {
            return sDate ? new Date(sDate) : null;
        },
        onCreateFromPopover: function (oEvent) {

            const oModel = this.getView().getModel();

            // ✅ Get selected date from popover context (important)
            const oPopoverModel = this._oPopover.getModel();
            const aBookings = oPopoverModel.getData();

            let oDate = null;

            if (aBookings && aBookings.length > 0) {
                oDate = aBookings[0].date;
            }

            // ✅ Initialize booking properly
            oModel.setProperty("/booking", {
                date: oDate,   // prefill same date
                roomType: this.byId("roomType").getSelectedKey() || "",
                startTime: "",
                endTime: "",
                description: "",
                persons: ""
            });

            // ✅ Open dialog
            if (!this._oDialog) {

                Fragment.load({
                    id: this.getView().getId(),
                    name: "sumit.view.BookingDialog",
                    controller: this
                }).then(function (oDialog) {

                    this._oDialog = oDialog;
                    this.getView().addDependent(this._oDialog);

                    this._oDialog.open();

                }.bind(this));

            } else {
                this._oDialog.open();
            }
        }

    });
});