using { inlineedit as my } from '../db/schema';

service AdminService {

  @odata.draft.enabled
  entity Users     as projection on my.Users;

  entity Divisions as projection on my.Divisions;
}

// Auto-generate a value help for every association pointing to Divisions
// (used for the inline-edit search help on Users.division → verification ②)
annotate my.Divisions with @cds.odata.valuelist;
