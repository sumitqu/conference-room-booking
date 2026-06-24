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