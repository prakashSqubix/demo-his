/**
 * CardInputForm Unit Tests
 * 
 * Tests for dynamic form generation and validation
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CardInputForm } from '../CardInputForm';
import { InputSchema } from '@/types/dashboard';

describe('CardInputForm', () => {
  const mockOnChange = vi.fn();
  const mockOnPreview = vi.fn();

  const sampleSchema: InputSchema = {
    fields: [
      {
        name: 'title',
        type: 'string',
        label: 'Title',
        required: true,
        placeholder: 'Enter title',
      },
      {
        name: 'count',
        type: 'number',
        label: 'Count',
        required: false,
        min: 0,
        max: 100,
      },
      {
        name: 'enabled',
        type: 'boolean',
        label: 'Enabled',
      },
    ],
  };

  it('renders form fields based on schema', () => {
    render(
      <CardInputForm
        inputSchema={sampleSchema}
        initialValues={{}}
        onChange={mockOnChange}
      />
    );

    expect(screen.getByLabelText(/Title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Count/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Enabled/i)).toBeInTheDocument();
  });

  it('shows required indicator for required fields', () => {
    render(
      <CardInputForm
        inputSchema={sampleSchema}
        initialValues={{}}
        onChange={mockOnChange}
      />
    );

    const titleLabel = screen.getByText(/Title/i);
    expect(titleLabel.parentElement).toHaveTextContent('*');
  });

  it('calls onChange when field values change', async () => {
    render(
      <CardInputForm
        inputSchema={sampleSchema}
        initialValues={{}}
        onChange={mockOnChange}
      />
    );

    const titleInput = screen.getByLabelText(/Title/i);
    fireEvent.change(titleInput, { target: { value: 'Test Title' } });

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });
  });

  it('renders fallback key-value editor when no schema provided', () => {
    render(
      <CardInputForm
        inputSchema={undefined}
        initialValues={{}}
        onChange={mockOnChange}
      />
    );

    expect(screen.getByText(/No input schema defined/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Key/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Value/i)).toBeInTheDocument();
  });

  it('renders preview button when onPreview provided', () => {
    render(
      <CardInputForm
        inputSchema={sampleSchema}
        initialValues={{}}
        onChange={mockOnChange}
        onPreview={mockOnPreview}
      />
    );

    const previewButton = screen.getByRole('button', { name: /Preview/i });
    expect(previewButton).toBeInTheDocument();
    
    fireEvent.click(previewButton);
    expect(mockOnPreview).toHaveBeenCalled();
  });

  it('validates number field min/max constraints', () => {
    render(
      <CardInputForm
        inputSchema={sampleSchema}
        initialValues={{}}
        onChange={mockOnChange}
      />
    );

    const countInput = screen.getByLabelText(/Count/i) as HTMLInputElement;
    expect(countInput.min).toBe('0');
    expect(countInput.max).toBe('100');
  });
});
