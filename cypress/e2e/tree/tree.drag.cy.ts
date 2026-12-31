describe('Tree[Drag]', () => {
  it('moves a nested leaf before a root node and removes it from the old parent', () => {
    cy.visit('/#/cn/component/shineout/Tree?tab=examples&example=可拖拽');
    cy.get('[id="example-可拖拽"]').parent().next().as('example');

    const labels = () => cy.get('@example').find('[data-role="text"]');
    const node = (name: string) =>
      labels()
        .contains(new RegExp(`^${name}$`))
        .closest('[draggable="true"]');
    const order = (expected: string[]) => {
      labels().should(($labels) => {
        expect(Array.from($labels, (label) => label.textContent)).to.deep.equal(expected);
      });
    };

    node('node 0').find('[data-icon] > span').first().click();
    node('node 0-0').find('[data-icon] > span').first().click();
    order(['node 0', 'node 0-0', 'node 0-0-0', 'node 1', 'node 2', 'node 3']);
    node('node 0-0-0').parents('[draggable="true"]').should('have.length', 2);

    const dataTransfer = new DataTransfer();
    node('node 0-0-0').trigger('dragstart', { dataTransfer });
    node('node 2').children().first().trigger('dragover', 'top', { dataTransfer });
    node('node 0-0-0').trigger('dragend', { dataTransfer });

    order(['node 0', 'node 1', 'node 0-0-0', 'node 2', 'node 3']);
    node('node 0-0-0').parents('[draggable="true"]').should('not.exist');

    // Reopen the source branch to check that moving the leaf did not duplicate it.
    node('node 0').find('[data-icon] > span').first().click();
    order(['node 0', 'node 0-0', 'node 1', 'node 0-0-0', 'node 2', 'node 3']);
    node('node 0-0').find('[draggable="true"]').should('not.exist');
  });
});
