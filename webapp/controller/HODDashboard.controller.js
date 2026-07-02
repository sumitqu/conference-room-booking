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

    fetch(`/booking-api/odata/v4/booking/Bookings(${oBooking.ID})`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "HOD_APPROVED", currentStage: "ADMIN" })
    })
        .then(() => fetch("/booking-api/odata/v4/booking/Bookings"))
        .then(res => res.json())
        .then(data => {
            oModel.setProperty("/bookings", data.value || []);            
            oModel.refresh(true);
            this._updateCalendar();
        })
        .catch(err => {
            sap.m.MessageBox.error("Failed to approve booking");
            console.error(err);
        });
},

        // ✅ REJECT
onRejectBooking: function (oEvent) {
    const oBooking = oEvent.getSource().getBindingContext().getObject();
    const oModel = this.getView().getModel();

    fetch(`/booking-api/odata/v4/booking/Bookings(${oBooking.ID})`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "REJECTED", currentStage: "COMPLETED" })
    })
        .then(() => fetch("/booking-api/odata/v4/booking/Bookings"))
        .then(res => res.json())
        .then(data => {
            oModel.setProperty("/bookings", data.value || []);            
            oModel.refresh(true);
            this._updateCalendar();

        })
        .catch(err => {
            sap.m.MessageBox.error("Failed to reject booking");
            console.error(err);
        });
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
