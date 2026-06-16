sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"users/test/integration/pages/UsersList"
], function (JourneyRunner, UsersList) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('users') + '/test/flpSandbox.html#users-tile',
        pages: {
			onTheUsersList: UsersList
        },
        async: true
    });

    return runner;
});

