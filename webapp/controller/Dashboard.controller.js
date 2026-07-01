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


            const oModel = this.getOwnerComponent().getModel()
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

    // ✅ STEP 1: Validate Room Type

    const oRoomType = this.byId("roomType");
    const sRoomType = oRoomType.getSelectedKey(); 


    if (!sRoomType) {
        oRoomType.setValueState("Error");
        oRoomType.setValueStateText("Room Type is required");
        sap.m.MessageToast.show("Please select Room Type first");
        return;
    }

    oRoomType.setValueState("None");

    const aSelectedDates = oEvent.getSource().getSelectedDates();

    if (aSelectedDates.length === 0) {
        return;
    }

    // ✅ STEP 2: Get Selected Date
    const oSelectedDate = aSelectedDates[0].getStartDate();

    const oModel = this.getView().getModel();
    oModel.setProperty("/booking/date", oSelectedDate);

    const aBookings = oModel.getProperty("/bookings") || [];



    // ✅ Step A: find ALL bookings for that date
    const aAllMatches = aBookings.filter(b =>
        new Date(b.date).toDateString() === oSelectedDate.toDateString()
    );

    // ✅ Step B: apply view filter
    const sView = oModel.getProperty("/currentView");

    const aMatches = aAllMatches.filter(b => {

        if (sView === "EMPLOYEE") return true;
        if (sView === "HOD") return true;
        if (sView === "ADMIN") return b.status === "HOD_APPROVED";

        return false;
    });

    // ✅ STEP 4: SORT
    const aSortedMatches = [...aMatches].sort((a, b) =>
        (a.startTime || "").localeCompare(b.startTime || "")
    );

    // ✅ STEP 5: IF BOOKINGS EXIST → SHOW POPOVER
    if (aAllMatches.length > 0) {

        // ✅ Safe destroy (fix corrupted popover)
        if (this._oPopover && this._oPopover.destroy) {
            this._oPopover.destroy();
        }
        this._oPopover = null;

        // ✅ Create new popover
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
                this._oPopover.openBy(oEvent.getSource());
            }

        }.bind(this));

        return;
    }

    // ✅ STEP 6: NO BOOKINGS → OPEN DIALOG
    if (!this._oDialog) {
        this._oDialog = sap.ui.xmlfragment(
            "bookingDialog",
            "sumit.view.BookingDialog",
            this
        );
        this.getView().addDependent(this._oDialog);
    }

    // ✅ Initialize booking object
    oModel.setProperty("/booking", {
        date: oSelectedDate,
        roomType: sRoomType,
        startTime: "",
        endTime: "",
        description: "",
        persons: ""
    });

    this._oDialog.open();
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
            const aBookings = oModel.getProperty("/bookings");

            const index = aBookings.findIndex(b => b.id === oSelectedBooking.id);

            if (index !== -1) {

                aBookings[index].status = "CANCELLED";
                aBookings[index].currentStage = "COMPLETED";
                aBookings[index].type = this._getTypeByStatus("CANCELLED");

                aBookings[index].history.push({
                    role: "EMPLOYEE",
                    action: "CANCELLED",
                    by: "CURRENT_USER",
                    date: new Date().toISOString(),
                    remarks: "Cancelled by user"
                });
            }

            oModel.setProperty("/bookings", [...aBookings]);
            this._updateCalendarDates();
        },

 onSubmitBooking: function () {

    console.log("Submit clicked");

    const oModel = this.getView().getModel();
    const oBookingData = oModel.getProperty("/booking") || {};

    const sRoomType = oBookingData.roomType;
    const sDate = oBookingData.date;
    const sStartTime = oBookingData.startTime;
    const sEndTime = oBookingData.endTime;
    const sDesc = oBookingData.description || "";
    const sPersons = oBookingData.persons || "";

    // ✅ FIXED HELPER FUNCTION
    const toMinutes = (timeStr) => {

        if (!timeStr) return 0;

        // ✅ FIX: handle UI5 weird space
        timeStr = timeStr.replace(/\u202f/g, " ").trim();

        if (timeStr.includes("AM") || timeStr.includes("PM")) {

            const [time, modifier] = timeStr.split(" ");
            let [hours, minutes] = time.split(":");

            hours = parseInt(hours, 10);
            minutes = parseInt(minutes, 10);

            if (modifier === "PM" && hours !== 12) {
                hours += 12;
            }

            if (modifier === "AM" && hours === 12) {
                hours = 0;
            }

            return hours * 60 + minutes;
        }

        const parts = timeStr.split(":");
        return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    };

    // ✅ GET CONTROL
    const oRoomTypeCtrl = sap.ui.core.Fragment.byId(
        this.getView().getId(),
        "dlgRoomType"
    );

    // ✅ VALIDATION 1
    if (!sRoomType) {
        if (oRoomTypeCtrl) {
            oRoomTypeCtrl.setValueState("Error");
            oRoomTypeCtrl.setValueStateText("Room Type is required");
        }
        sap.m.MessageToast.show("Room Type is required");
        return;
    }

    // ✅ VALIDATION 2
    if (!sDate) {
        sap.m.MessageToast.show("Date is required");
        return;
    }

    // ✅ VALIDATION 3
    if (!sStartTime || !sEndTime) {
        sap.m.MessageToast.show("Start and End time are required");
        return;
    }

    // ✅ DATE CHECK
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const bookingDate = new Date(sDate);
    bookingDate.setHours(0, 0, 0, 0);

    if (bookingDate < today) {
        sap.m.MessageToast.show("Cannot book for past dates");
        return;
    }

    // ✅ TIME CHECK (TODAY)
    const now = new Date();

    if (bookingDate.getTime() === today.getTime()) {

        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const startMinutes = toMinutes(sStartTime);

        console.log("NOW:", currentMinutes);
        console.log("START:", startMinutes);

        if (startMinutes < currentMinutes) {
            sap.m.MessageToast.show("Cannot book for past time");
            return;
        }
    }

    // ✅ TIME RANGE VALIDATION
    if (toMinutes(sStartTime) >= toMinutes(sEndTime)) {
        sap.m.MessageToast.show("End time must be greater than Start time");
        return;
    }

    // ✅ RESET ERROR
    if (oRoomTypeCtrl) {
        oRoomTypeCtrl.setValueState("None");
    }

    const aBookings = oModel.getProperty("/bookings") || [];

    // ✅ BOOKING OBJECT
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
        currentStage: "HOD",
        type: this._getTypeByStatus("NEW"),
        createdBy: "CURRENT_USER",
        createdOn: new Date().toISOString(),
        history: [
            {
                role: "EMPLOYEE",
                action: "CREATED",
                by: "CURRENT_USER",
                date: new Date().toISOString(),
                remarks: ""
            }
        ]
    };

    // ✅ CONFLICT CHECK
    const bConflict = this._isTimeConflict(oBooking, aBookings);

    if (bConflict) {
        sap.m.MessageBox.error("This room is already booked for the selected time.");
        return;
    }

    // ✅ EDIT / CREATE
    if (this._editingBooking) {

        const index = aBookings.findIndex(b => b.id === this._editingBooking.id);

        if (index !== -1) {
            aBookings[index] = { ...aBookings[index], ...oBooking };
        }

        this._editingBooking = null;
        sap.m.MessageToast.show("Booking Updated");

    } else {

        aBookings.push(oBooking);
        sap.m.MessageToast.show("Booking Created");
    }

    // ✅ SAVE
    oModel.setProperty("/bookings", [...aBookings]);

    // ✅ RESET
    oModel.setProperty("/booking", {});

    // ✅ REFRESH
    this._updateCalendarDates();

    // ✅ CLOSE
    this._oDialog.close();
},
onViewChange: function (oEvent) {

    const sKey = oEvent.getParameter("item").getKey();

    console.log("Selected:", sKey);   // ✅ ADD THIS

    const oRouter = sap.ui.core.UIComponent.getRouterFor(this);

    if (sKey === "HOD") {
        console.log("Navigating to HOD");   // ✅ ADD THIS
        oRouter.navTo("hod");
    }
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


            onApproveBooking: function (oEvent) {

            const oContext = oEvent.getSource().getBindingContext();
            const oBooking = oContext.getObject();

            const oModel = this.getView().getModel();
            const aBookings = oModel.getProperty("/bookings");

            const index = aBookings.findIndex(b => b.id === oBooking.id);

            if (index === -1) {
                return;
            }

            // ✅ HOD Approval
            if (oBooking.status === "NEW") {

                aBookings[index].status = "HOD_APPROVED";
                aBookings[index].currentStage = "ADMIN";

                aBookings[index].history.push({
                    role: "HOD",
                    action: "APPROVED",
                    by: "HOD_USER",
                    date: new Date().toISOString(),
                    remarks: "Approved by HOD"
                });

            } 
            // ✅ ADMIN Approval (FINAL)
            else if (oBooking.status === "HOD_APPROVED") {

                aBookings[index].status = "ADMIN_APPROVED";
                aBookings[index].currentStage = "COMPLETED";

                aBookings[index].history.push({
                    role: "ADMIN",
                    action: "APPROVED",
                    by: "ADMIN_USER",
                    date: new Date().toISOString(),
                    remarks: "Final approval by Admin"
                });
            } 
            else {
                return; // 🚫 block invalid state
            }

            // ✅ Update color
            aBookings[index].type = this._getTypeByStatus("APPROVED");

            // ✅ Update model
            oModel.setProperty("/bookings", [...aBookings]);

            // ✅ Refresh calendar
            this._updateCalendarDates();
        },
        onRejectBooking: function (oEvent) {

        const oContext = oEvent.getSource().getBindingContext();
        const oBooking = oContext.getObject();

        const oModel = this.getView().getModel();
        const aBookings = oModel.getProperty("/bookings");

        const index = aBookings.findIndex(b => b.id === oBooking.id);

        if (index === -1) {
            return;
        }

        // ✅ HOD Reject
        if (oBooking.status === "NEW") {

            aBookings[index].status = "REJECTED";
            aBookings[index].currentStage = "COMPLETED";

            aBookings[index].history.push({
                role: "HOD",
                action: "REJECTED",
                by: "HOD_USER",
                date: new Date().toISOString(),
                remarks: "Rejected by HOD"
            });

        } 
        // ✅ ADMIN Reject
        else if (oBooking.status === "HOD_APPROVED") {

            aBookings[index].status = "REJECTED";
            aBookings[index].currentStage = "COMPLETED";

            aBookings[index].history.push({
                role: "ADMIN",
                action: "REJECTED",
                by: "ADMIN_USER",
                date: new Date().toISOString(),
                remarks: "Rejected by Admin"
            });
        } 
        else {
            return; // 🚫 block invalid state
        }

        // ✅ Update color
        aBookings[index].type = this._getTypeByStatus("REJECTED");

        // ✅ Update model
        oModel.setProperty("/bookings", [...aBookings]);

        // ✅ Refresh calendar
        this._updateCalendarDates();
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