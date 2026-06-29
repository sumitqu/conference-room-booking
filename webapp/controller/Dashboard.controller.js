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
                calendarDates: [],
                selectedRoomType: "",
                userRole: "Employee" // or "Manager"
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

                    aBookingsForDate.sort((a, b) => (a.time || "").localeCompare(b.time || "")).forEach(b => {
                        sTooltip += (b.time || "") + " | " + b.status + "\n";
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
                const aBookings = oModel.getProperty("/bookings");

                const aMatches = aBookings.filter(b =>
                    new Date(b.date).toDateString() === oSelectedDate.toDateString()
                );
                const aSortedMatches = aMatches.sort((a, b) =>
                    (a.time || "").localeCompare(b.time || "")
                );

                // ✅ IF BOOKINGS EXIST → ONLY SHOW POPOVER
                    if (aMatches.length > 0) {

                        const aSortedMatches = aMatches.sort((a, b) =>
                            (a.time || "").localeCompare(b.time || "")
                        );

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

                                this._oPopover.openBy(oEvent.getSource());

                            }.bind(this));

                        } else {

                            const oTempModel = new JSONModel(aSortedMatches);
                            this._oPopover.setModel(oTempModel);

                            this._oPopover.openBy(oEvent.getSource());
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

            const oRoomType = Fragment.byId("bookingDialog", "dlgRoomType");
            const sRoomType = oRoomType.getSelectedKey();
            const sTitle = Fragment.byId("bookingDialog", "dlgTitle").getValue();
            const sDesc = Fragment.byId("bookingDialog", "dlgDesc").getValue();

            if (!sRoomType) {
                oRoomType.setValueState("Error");
                oRoomType.setValueStateText("Room Type is required");
                return;
            }

            oRoomType.setValueState("None");

            // ✅ Get date
            const oCalendar = this.byId("calendar");
            const aDates = oCalendar.getSelectedDates();
            const oDate = aDates.length ? aDates[0].getStartDate() : null;
            const sDate = oDate ? oDate.toISOString() : null;
            const oTimePicker = Fragment.byId("bookingDialog", "dlgTime");
            const sTime = oTimePicker ? oTimePicker.getValue() : "";
            // ✅ Booking object
            const oBooking = {
                id: Date.now().toString(),   // ✅ required for future

                roomType: sRoomType,
                date: sDate,                 // ✅ from Step 2
                time: sTime,
                title: sTitle || "Booking",
                description: sDesc || "",

                status: "NEW",
                type: this._getTypeByStatus("NEW"),

                createdBy: "CURRENT_USER",   // placeholder
                createdOn: new Date().toISOString()
            };

            const oModel = this.getView().getModel();
            const aBookings = oModel.getProperty("/bookings");

            // ✅ EDIT MODE
            if (this._editingBooking) {

                const index = aBookings.findIndex(b => b.id === this._editingBooking.id);

                if (index !== -1) {
                    aBookings[index].roomType = sRoomType;
                    aBookings[index].title = sTitle;
                    aBookings[index].description = sDesc;
                    aBookings[index].time = sTime;
                }

                this._editingBooking = null;

                MessageToast.show("Booking Updated");

            } else {

                // ✅ CREATE MODE (your existing code)
                aBookings.push(oBooking);
                MessageToast.show("Booking Created");
            }
            oModel.setProperty("/bookings", [...aBookings]);
            this._updateCalendarDates();
            this._oDialog.close();
        },

        // ✅ FILTER VALIDATION
        onRoomTypeChange: function (oEvent) {
            const oSelect = oEvent.getSource();
            const sKey = oSelect.getSelectedKey();
            const oModel = this.getView().getModel();

            if (!sKey) {
                oSelect.setValueState("Error");
                oSelect.setValueStateText("Room Type is required");
            } else {
                oSelect.setValueState("None");
            }
            oModel.setProperty("/selectedRoomType", sKey);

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
        onCreateFromPopover: function () {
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