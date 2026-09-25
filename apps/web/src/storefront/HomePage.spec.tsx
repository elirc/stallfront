import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderRoute } from '../../test/render';

describe('home page', () => {
  it('shows the state of each service', async () => {
    mockApi({ 'GET /health/ready': { status: 'ok', checks: { database: 'up', redis: 'up' } } });
    renderRoute('/');
    expect(await screen.findByText('database')).toBeInTheDocument();
    expect(screen.getAllByText('up')).toHaveLength(2);
  });

  it('explains a failure and can try again', async () => {
    const calls = mockApi({
      'GET /health/ready': () => ({ status: 422, body: { detail: 'No.' } }),
    });
    renderRoute('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('No.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(calls.length).toBe(2);
  });

  it('has a page for unknown addresses', () => {
    mockApi({});
    renderRoute('/no/such/page');
    expect(screen.getByRole('heading', { name: /could not find/ })).toBeInTheDocument();
  });
});
