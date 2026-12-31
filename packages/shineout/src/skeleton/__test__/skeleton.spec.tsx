import React from 'react';
import { cleanup, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Skeleton } from 'shineout';

afterEach(cleanup);

describe('Skeleton', () => {
  it('replaces the entire placeholder when content is ready and can return to loading', () => {
    const { getAllByRole, queryByText, rerender, queryByRole } = render(
      <Skeleton loading animation>
        Profile
      </Skeleton>,
    );
    expect(queryByText('Profile')).toBeNull();
    expect(getAllByRole('listitem')).toHaveLength(3);
    rerender(<Skeleton loading={false}>Profile</Skeleton>);
    expect(queryByRole('list')).toBeNull();
    expect(queryByText('Profile')).toBeVisible();
    rerender(
      <Skeleton loading text={false} image>
        Profile
      </Skeleton>,
    );
    expect(queryByText('Profile')).toBeNull();
    expect(queryByRole('list')).toBeNull();
  });

  it('sizes individual rows and moves the image to the other side', () => {
    const names = { root: 'loading', text: 'lines', image: 'portrait', button: 'actions' };
    const { container, getAllByRole, rerender } = render(
      <Skeleton
        loading
        classNames={names}
        styles={{ image: { opacity: 0.4 } }}
        text={{ rows: 2, width: ['80%', 60], height: [18, 12] }}
        image={{ shape: 'square', size: 'large' }}
        button={{ position: 'right', size: 'small', count: 2 }}
      />,
    );
    const root = container.querySelector('.loading')!;
    expect(root.firstElementChild).toHaveClass('portrait');
    expect(root.firstElementChild).toHaveStyle({ opacity: '0.4' });
    expect(root.querySelector('.actions')!.children).toHaveLength(2);
    const rows = getAllByRole('listitem');
    expect(rows[0]).toHaveStyle({ width: '80%', height: '18px' });
    expect(rows[1]).toHaveStyle({ width: '60px', height: '12px' });
    rerender(
      <Skeleton
        loading
        classNames={names}
        text={{ rows: 2, width: '40%', height: 14 }}
        image={{ position: 'right' }}
        button
      />,
    );
    expect(root.lastElementChild).toHaveClass('portrait');
    expect(root.querySelector('.actions')!.children).toHaveLength(1);
    expect(getAllByRole('listitem')[0].style.width).toBe('');
    expect(getAllByRole('listitem')[1]).toHaveStyle({ width: '40%', height: '14px' });
  });
});
