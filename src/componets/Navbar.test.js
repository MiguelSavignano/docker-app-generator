import React from 'react';
import { render } from '@testing-library/react';
import { StateContext } from '../state';
import { Navbar } from './Navbar';

test('renders the navigation and resolves the Docker logo asset', () => {
  const state = { appMode: { label: 'React' } };
  const { getByRole } = render(
    <StateContext.Provider value={[state, jest.fn()]}>
      <Navbar />
    </StateContext.Provider>
  );

  const navigation = getByRole('navigation', { name: 'main navigation' });
  expect(navigation).toBeInTheDocument();
  expect(getByRole('img', { name: 'docker-logo' })).toHaveAttribute('src', 'docker-logo.png');
});
