sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    "use strict";
    return Controller.extend("sumit.controller.AdminDashboard", {
        onInit: function () {
            const oModel = this.getOwnerComponent().getModel();
            this.getView().setModel(oModel);
            oModel.setProperty("/currentView", "ADMIN");
        },
onApproveBooking: function (oEvent) {
    const oBooking = oEvent.getSource().getBindingContext().getObject();
    const oModel = this.getView().getModel();

    fetch(`/booking-api/odata/v4/booking/Bookings(${oBooking.ID})`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ADMIN_APPROVED", currentStage: "COMPLETED" })
    })
        .then(() => fetch("/booking-api/odata/v4/booking/Bookings"))
        .then(res => res.json())
        .then(data => {
            oModel.setProperty("/bookings", data.value || []);
        })
        .catch(err => {
            sap.m.MessageBox.error("Failed to approve booking");
            console.error(err);
        });
},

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
        })
        .catch(err => {
            sap.m.MessageBox.error("Failed to reject booking");
            console.error(err);
        });
},
    });
});