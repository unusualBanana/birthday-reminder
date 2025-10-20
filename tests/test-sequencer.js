const Sequencer = require('@jest/test-sequencer').default;

class DomainFirstTestSequencer extends Sequencer {
  sort(tests) {
    // Sort tests to run domain tests first, then application, infrastructure, presentation, e2e
    const testOrder = ['domain', 'application', 'infrastructure', 'presentation', 'e2e'];

    return tests.sort((testA, testB) => {
      const getTestType = test => {
        const path = test.path;
        for (const type of testOrder) {
          if (path.includes(`/${type}/`)) {
            return type;
          }
        }
        return 'other';
      };

      const typeA = getTestType(testA);
      const typeB = getTestType(testB);

      const orderA = testOrder.indexOf(typeA);
      const orderB = testOrder.indexOf(typeB);

      if (orderA !== orderB) {
        return orderA - orderB;
      }

      // If same type, sort alphabetically
      return testA.path.localeCompare(testB.path);
    });
  }
}

module.exports = DomainFirstTestSequencer;
