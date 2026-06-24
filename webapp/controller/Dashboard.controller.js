sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast"
], function (Controller, JSONModel, MessageToast) {
    "use strict";

    return Controller.extend("sumit.controller.Dashboard", {

        onInit: function () {
            const oModel = new JSONModel({
                startDate: new Date(),
                calendarRows: [
                    {
                        appointments: []
                    }
                ]
            });

            this.getView().setModel(oModel);
        },
        onCancelDialog: function () {
            this._oDialog.close();
        },
        onDateSelect: function (oEvent) {
            const aSelectedDates = oEvent.getSource().getSelectedDates();
            if (aSelectedDates.length > 0) {
                if (!this._oDialog) {
                    this._oDialog = sap.ui.xmlfragment("sumit.view.BookingDialog", this);
                    this.getView().addDependent(this._oDialog);
                }

            this._oDialog.open();        
        }
        },
        onSubmitBooking: function () {

            const oRoomType = sap.ui.getCore().byId("dlgRoomType");
            const sRoomType = oRoomType.getSelectedKey();

            if (!sRoomType) {
                oRoomType.setValueState("Error");
                oRoomType.setValueStateText("Room Type is required");
                return;
            }

            oRoomType.setValueState("None");

            sap.m.MessageToast.show("Booking Created");

            this._oDialog.close();
        },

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