import * as Environments from '../Environments';

describe('src/types/Environments', () => {
  it('exports expected environment arrays and does not export staging', () => {
    expect(Environments.stagingAndProd).toEqual(['stage-beta', 'prod-beta', 'stage', 'prod']);
    expect(Environments.fedramp).toEqual(['gov', 'govStage', 'gov-beta', 'govStage-beta']);
    expect(Environments.stagingAndProdStable).toEqual(['stage', 'prod']);
    expect(Environments.stagingAndProdBeta).toEqual(['stage-beta', 'prod-beta']);
    expect((Environments as Record<string, unknown>).staging).toBeUndefined();
  });
});
