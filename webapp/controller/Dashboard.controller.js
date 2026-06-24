sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/core/Fragment"
], function (Controller, JSONModel, MessageToast, Fragment) {
    "use strict";

    return Controller.extend("sumit.controller.Dashboard", {

        // ✅ INIT
        onInit: function () {

            const oModel = new JSONModel({
                startDate: new Date(),
                bookings: []   // main data
            });

            this.getView().setModel(oModel);
        },

        // ✅ OPEN DIALOG ON DATE CLICK
        onDateSelect: function (oEvent) {

            const aSelectedDates = oEvent.getSource().getSelectedDates();

            if (aSelectedDates.length > 0) {

                if (!this._oDialog) {
                    this._oDialog = sap.ui.xmlfragment(
                        "bookingDialog",              // ✅ fragment ID
                        "sumit.view.BookingDialog",
                        this
                    );
                    this.getView().addDependent(this._oDialog);
                }

                this._oDialog.open();
            }
        },

        // ✅ CANCEL BUTTON
        onCancelDialog: function () {
            this._oDialog.close();
        },

        // ✅ SUBMIT BOOKING
        onSubmitBooking: function () {

            console.log("Submit clicked");

            // ✅ Access fragment control correctly
            const oRoomType = Fragment.byId("bookingDialog", "dlgRoomType");
            const sRoomType = oRoomType.getSelectedKey();

            if (!sRoomType) {
                oRoomType.setValueState("Error");
                oRoomType.setValueStateText("Room Type is required");
                return;
            }

            oRoomType.setValueState("None");

            // ✅ Get selected date from calendar
            const oCalendar = this.byId("calendar");
            const aDates = oCalendar.getSelectedDates();
            const oDate = aDates.length ? aDates[0].getStartDate() : null;

            // ✅ Create booking
            const oBooking = {
                roomType: sRoomType,
                date: oDate,
                title: "Booking",
                status: "NEW",
                type: "Type01"   // for calendar color
            };

            // ✅ Push into model
            const oModel = this.getView().getModel();
            const aBookings = oModel.getProperty("/bookings");

            aBookings.push(oBooking);

            // ✅ Force UI refresh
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
        }

    });
});