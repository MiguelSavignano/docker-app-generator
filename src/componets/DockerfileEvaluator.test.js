import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { DockerfileEvaluator } from './DockerfileEvaluator';

test('evaluates a Dockerfile upload and jumps to a flagged line', async () => {
  render(<DockerfileEvaluator />);
  const source = 'FROM node:latest\r\nWORKDIR app\r\nCMD ["node", "server.js"]';
  const file = new File([source], 'Dockerfile.production');
  file.text = async () => source;

  fireEvent.change(screen.getByLabelText('Upload Dockerfile'), { target: { files: [file] } });

  expect(await screen.findByText('Base image uses the floating latest tag')).toBeInTheDocument();
  expect(screen.getByText('Dockerfile.production')).toBeInTheDocument();
  const editor = screen.getByRole('textbox', { name: 'Your Dockerfile' });
  fireEvent.click(screen.getByRole('button', { name: 'Line 2' }));
  expect(editor.value.slice(editor.selectionStart, editor.selectionEnd)).toBe('WORKDIR app');

  fireEvent.change(editor, { target: { value: 'FROM node:22-slim\nWORKDIR /app\nUSER node\nCMD ["node", "server.js"]' } });
  expect(screen.queryByText('Base image uses the floating latest tag')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Evaluate Dockerfile' }));
  expect(screen.getByText('No issues found by these checks.')).toBeInTheDocument();
});

test('rejects oversized uploads before reading them', () => {
  render(<DockerfileEvaluator />);
  const file = new File(['A'.repeat(256 * 1024 + 1)], 'Dockerfile');
  file.text = jest.fn();

  fireEvent.change(screen.getByLabelText('Upload Dockerfile'), { target: { files: [file] } });

  expect(screen.getByRole('alert')).toHaveTextContent('256 KB');
  expect(file.text).not.toHaveBeenCalled();
});
