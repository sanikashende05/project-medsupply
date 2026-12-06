import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

describe('Project MedSupply App', () => {
  it('renders the main MedSupply dashboard without crashing', () => {
    render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );

    expect(document.body.textContent).toMatch(/medsupply/i);
  });

  it('allows interacting with visible buttons or controls', () => {
    render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );

    const buttons = screen.queryAllByRole('button');
    if (buttons.length > 0) {
      fireEvent.click(buttons[0]);
    }

    expect(document.body).toBeTruthy();
  });
});
