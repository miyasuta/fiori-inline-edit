namespace inlineedit;

using { cuid } from '@sap/cds/common';

entity Users : cuid {
  name      : String;
  adminFlag : Boolean;
  division  : Association to Divisions;
}

entity Divisions : cuid {
  name : String;
}
