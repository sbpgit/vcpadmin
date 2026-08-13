sap.ui.define([], function () {
    "use strict";
    return {
        formatDate: function (value) {
            if (!value) return "";

            const date = new Date(value);

            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, "0");
            const dd = String(date.getDate()).padStart(2, "0");

            return `${yyyy}-${mm}-${dd}`;
        },
        formatTimestamp: function (sValue) {

            if (!sValue) {
                return "";
            }

            const date = new Date(sValue);

            return new Intl.DateTimeFormat("en-US", {
                year: "numeric",
                month: "long",
                day: "2-digit",
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit",
                hour12: true,
                timeZoneName: "shortOffset"
            }).format(date);
        }
    };
});