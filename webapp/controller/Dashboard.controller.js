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
                bookings: []
            });

            this.getView().setModel(oModel);
        },
        onDateSelect: function (oEvent) {

    const aSelectedDates = oEvent.getSource().getSelectedDates();

    if (aSelectedDates.length > 0) {

        const oSelectedDate = aSelectedDates[0].getStartDate();

        const oModel = this.getView().getModel();
        const aBookings = oModel.getProperty("/bookings");

        const aMatches = aBookings.filter(b =>
            new Date(b.date).toDateString() === oSelectedDate.toDateString()
        );

        // ✅ IF BOOKINGS EXIST → ONLY SHOW POPOVER
        if (aMatches.length > 0) {
            this._aSelectedBookings = aMatches;

                if (!this._oPopover) {
                    this._oPopover = sap.ui.xmlfragment(
                        "bookingPopover",
                        "sumit.view.BookingPopover",
                        this
                    );
                    this.getView().addDependent(this._oPopover);
                }

                const oTempModel = new JSONModel(aMatches);
                this._oPopover.setModel(oTempModel);
                this._oPopover.openBy(oEvent.getSource());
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
}
        ,
        onClosePopover: function () {
            this._oPopover.close();
        },

        // ✅ CANCEL
        onCancelDialog: function () {
            if (this._oDialog) {
                this._oDialog.close();
            }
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

            aBookings.push(oBooking);

            oModel.setProperty("/bookings", [...aBookings]);

            MessageToast.show("Booking Created");

            this._oDialog.close();
        },

        // ✅ FILTER VALIDATION
        onRoomTypeChange: function (oEvent) {
            const oSelect = oEvent.getSource();
            const sKey = oSelect.getSelectedKey();

            if (!sKey) {
                oSelect.setValueState("Error");
                oSelect.setValueStateText("Room Type is required");
            } else {
                oSelect.setValueState("None");
            }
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
                    return "Type08";   // Pink
                default:
                    return "Type01";
            }
        },
        
        formatDate: function (sDate) {
            return sDate ? new Date(sDate) : null;
        },
        onCreateFromPopover: function () {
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
    });
});