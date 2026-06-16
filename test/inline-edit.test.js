const cds = require('@sap/cds');
const { GET, PATCH, expect } = cds.test(__dirname + '/..');

const ALICE = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';

// Backend guarantee behind UI verification ① (save succeeds):
// With cds.fiori.direct_crud, Fiori inline edit PATCHes the ACTIVE version
// directly (IsActiveEntity=true) — no EDIT/draftActivate dance.
describe('Inline edit – direct PATCH on active entity', () => {

  it('patchAdminFlagShouldUpdateActiveEntityDirectly', async () => {
    const res = await PATCH(
      `/odata/v4/admin/Users(ID=${ALICE},IsActiveEntity=true)`,
      { adminFlag: false }
    );
    expect(res.status).to.equal(200);
    expect(res.data.adminFlag).to.equal(false);
    expect(res.data.IsActiveEntity).to.equal(true);
  });

  it('patchDivisionShouldUpdateActiveEntityDirectly', async () => {
    const ENGINEERING = '22222222-2222-2222-2222-222222222222';
    const res = await PATCH(
      `/odata/v4/admin/Users(ID=${ALICE},IsActiveEntity=true)`,
      { division_ID: ENGINEERING }
    );
    expect(res.status).to.equal(200);
    expect(res.data.division_ID).to.equal(ENGINEERING);
  });

  it('valueListShouldBeExposedForDivision', async () => {
    // Divisions must be queryable as the value-help source (verification ②)
    const { data } = await GET(`/odata/v4/admin/Divisions`);
    expect(data.value.length).to.be.greaterThan(0);
  });
});
