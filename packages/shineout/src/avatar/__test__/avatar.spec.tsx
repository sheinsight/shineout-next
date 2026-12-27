import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Avatar } from 'shineout';

afterEach(cleanup);

describe('Avatar', () => {
  it('falls back after an image error and attempts the next source', () => {
    const onError = jest.fn(() => true);
    const { getByRole, getByText, queryByRole, rerender } = render(
      <Avatar
        alt='First'
        src='/first.png'
        srcSet='/first-2x.png 2x'
        draggable={false}
        crossOrigin='anonymous'
        onError={onError}
      >
        AB
      </Avatar>,
    );
    const image = getByRole('img', { name: 'First' });
    expect(image).toHaveAttribute('srcset', '/first-2x.png 2x');
    expect(image).toHaveAttribute('crossorigin', 'anonymous');
    expect(image).toHaveAttribute('draggable', 'false');
    fireEvent.error(image);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(queryByRole('img')).toBeNull();
    expect(getByText('AB')).toBeVisible();

    const keepImage = jest.fn(() => false);
    rerender(
      <Avatar alt='Second' src='/second.png' onError={keepImage}>
        CD
      </Avatar>,
    );
    const next = getByRole('img', { name: 'Second' });
    expect(next).toHaveAttribute('src', '/second.png');
    fireEvent.error(next);
    expect(keepImage).toHaveBeenCalledTimes(1);
    expect(next).toBeVisible();
  });

  it('prefers a custom image over an icon, and an icon over text', () => {
    const icon = <i>Star</i>;
    const { queryByText, getByRole, rerender } = render(
      <Avatar src={<img alt='Selected' />} icon={icon}>
        AB
      </Avatar>,
    );
    expect(getByRole('img', { name: 'Selected' })).toBeVisible();
    expect(queryByText('Star')).toBeNull();
    rerender(<Avatar icon={icon}>AB</Avatar>);
    expect(queryByText('Star')).toBeVisible();
    expect(queryByText('AB')).toBeNull();
  });

  it('fits initials to the available width and restores their scale when the gap shrinks', () => {
    const measure = jest
      .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('account') ? 48 : 40;
      });
    try {
      const { getByText, rerender } = render(
        <Avatar className='account' gap={14}>
          Long name
        </Avatar>,
      );
      expect(getByText('Long name')).toHaveStyle({ transform: 'scale(0.5)' });
      rerender(
        <Avatar className='account' gap={4}>
          Long name
        </Avatar>,
      );
      expect(getByText('Long name')).toHaveStyle({ transform: 'scale(1)' });
    } finally {
      measure.mockRestore();
    }
  });

  it('updates group overflow and passes only hidden members to the custom renderer', () => {
    const members = [
      <Avatar key='a'>A</Avatar>,
      <Avatar key='b'>B</Avatar>,
      <Avatar key='c'>C</Avatar>,
    ];
    const { getByText, queryByText, rerender } = render(
      <Avatar.Group max={1}>{members}</Avatar.Group>,
    );
    expect(getByText('+2')).toBeVisible();
    expect(queryByText('B')).toBeNull();
    rerender(
      <Avatar.Group
        max={2}
        renderMax={(items, count) => (
          <section>
            {count} more{items}
          </section>
        )}
      >
        {members}
      </Avatar.Group>,
    );
    expect(getByText('1 more')).toHaveTextContent('1 moreC');
    expect(getByText('B')).toBeVisible();
    rerender(<Avatar.Group max={3}>{members}</Avatar.Group>);
    expect(queryByText('1 more')).toBeNull();
    expect(getByText('C')).toBeVisible();
  });

  it('combines group and child styles with local overrides', () => {
    const { container, getByText } = render(
      <Avatar.Group
        size='large'
        shape='square'
        classNames={{ group: 'team', root: 'member' }}
        styles={{ root: { opacity: 0.6 } }}
      >
        <Avatar>A</Avatar>
        <Avatar
          size='small'
          shape='circle'
          classNames={{ root: 'owner' }}
          styles={{ root: { opacity: 1 } }}
        >
          B
        </Avatar>
      </Avatar.Group>,
    );
    expect(container.firstChild).toHaveClass('team');
    expect(getByText('A').parentElement).toHaveClass(
      'member',
      'soui-avatar-large',
      'soui-avatar-square',
    );
    expect(getByText('A').parentElement).toHaveStyle({ opacity: '0.6' });
    expect(getByText('B').parentElement).toHaveClass(
      'member',
      'owner',
      'soui-avatar-small',
      'soui-avatar-circle',
    );
    expect(getByText('B').parentElement).toHaveStyle({ opacity: '1' });
  });
});
