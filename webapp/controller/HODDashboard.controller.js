sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    "use strict";

    return Controller.extend("sumit.controller.HODDashboard", {

        // ✅ INIT
        onInit: function () {

            const oModel = this.getOwnerComponent().getModel();

            this.getView().setModel(oModel);

            // ✅ Set role for HOD
            oModel.setProperty("/currentView", "HOD");
        },

        // ✅ ROW CLICK (next step usage)
        onOpenRequest: function (oEvent) {

            const oBooking = oEvent.getSource().getBindingContext().getObject();
            console.log("HOD clicked request:", oBooking);
        },

        // ✅ APPROVE
        onApproveBooking: function (oEvent) {

            const oBooking = oEvent.getSource().getBindingContext().getObject();
            const oModel = this.getView().getModel();
            const aBookings = oModel.getProperty("/bookings") || [];

            const index = aBookings.findIndex(b => b.id === oBooking.id);
            if (index === -1) return;

            if (aBookings[index].status === "NEW") {

                aBookings[index].status = "HOD_APPROVED";
                aBookings[index].currentStage = "ADMIN";

                aBookings[index].history.push({
                    role: "HOD",
                    action: "APPROVED",
                    by: "HOD_USER",
                    date: new Date().toISOString(),
                    remarks: "Approved by HOD"
                });

                // ✅ status color
                aBookings[index].type = "Type10";
            }

            // ✅ update model
            oModel.setProperty("/bookings", [...aBookings]);
            oModel.refresh(true);

            // ✅ update calendar (very important)
            this._updateCalendar();
        },

        // ✅ REJECT
        onRejectBooking: function (oEvent) {

            const oBooking = oEvent.getSource().getBindingContext().getObject();
            const oModel = this.getView().getModel();
            const aBookings = oModel.getProperty("/bookings") || [];

            const index = aBookings.findIndex(b => b.id === oBooking.id);
            if (index === -1) return;

            if (aBookings[index].status === "NEW") {

                aBookings[index].status = "REJECTED";
                aBookings[index].currentStage = "COMPLETED";

                aBookings[index].history.push({
                    role: "HOD",
                    action: "REJECTED",
                    by: "HOD_USER",
                    date: new Date().toISOString(),
                    remarks: "Rejected by HOD"
                });

                // ✅ status color
                aBookings[index].type = "Type06";
            }

            // ✅ update model
            oModel.setProperty("/bookings", [...aBookings]);
            oModel.refresh(true);

            // ✅ update calendar
            this._updateCalendar();
        },

        // ✅ COMMON CALENDAR UPDATE (CLEAN REUSE)
        _updateCalendar: function () {

            const oDashboard = this.getOwnerComponent()
                .getRouter()
                .getViews()
                ._oCache.dashboard?.controller;

            if (oDashboard && oDashboard._updateCalendarDates) {
                oDashboard._updateCalendarDates();
            }
        }

    });
});
