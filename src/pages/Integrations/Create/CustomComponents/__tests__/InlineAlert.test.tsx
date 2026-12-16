import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { AlertVariant } from '@patternfly/react-core';
import InlineAlert from '../InlineAlert';

describe('InlineAlert', () => {
  it('renders the TLS verification alert with info variant', () => {
    render(<InlineAlert variant={AlertVariant.info} title="TLS verification will be enabled" />);

    expect(screen.getByText('TLS verification will be enabled')).toBeInTheDocument();
  });

  it('renders with the correct variant', () => {
    render(<InlineAlert variant={AlertVariant.warning} title="Warning message" />);

    expect(screen.getByText('Warning message')).toBeInTheDocument();
  });
});
