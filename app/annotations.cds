using AdminService from '../srv/service';

annotate AdminService.Users with @(
  UI: {
    HeaderInfo : {
      TypeName       : 'User',
      TypeNamePlural : 'Users',
      Title          : { $Type: 'UI.DataField', Value: name }
    },
    SelectionFields : [ name, adminFlag ],
    LineItem : [
      { $Type: 'UI.DataField',            Value: name,        Label: 'Name' },
      { $Type: 'UI.DataField',            Value: adminFlag,   Label: 'Admin' },
      { $Type: 'UI.DataField',            Value: division_ID, Label: 'Division' }
    ]
  }
);

// Show the division name (not the UUID) and render as a fixed-values dropdown.
// The dropdown holds the selected item's text client-side, so the displayed
// name updates immediately on selection (no save/re-read needed).
annotate AdminService.Users with {
  division @Common: {
    Text                     : division.name,
    TextArrangement          : #TextOnly,
    ValueListWithFixedValues : false
  };
}

annotate AdminService.Divisions with {
  name @title: 'Division';
}
