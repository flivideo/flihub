// The AWB page: Send to AWB and Resume in AWB, and no YLO button (28 Dec 2026).
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const { idle } = vi.hoisted(() => ({
  idle: () => ({ mutateAsync: async () => {}, isPending: false }),
}));

vi.mock('../hooks/usePoemWuiApi', () => ({
  usePoemWuiStatus: () => ({
    data: {
      success: true,
      projectFolder: 'z99-made-up',
      transcriptFound: true,
      srtFile: 'made-up.srt',
      transcript: 'made up words',
      awbJson: { exists: true, savedAt: null, currentStepId: null, sizeKb: 1, fullPath: 'x' },
    },
    isLoading: false,
    refetch: vi.fn(),
  }),
  useSendToPoem: idle,
  useResumeInAwb: idle,
}));

import { PoemWuiPage } from '../components/PoemWuiPage';

describe('PoemWuiPage', () => {
  it('offers Send to AWB and Resume in AWB, and no YLO button', () => {
    render(<PoemWuiPage />);
    expect(screen.getByRole('button', { name: 'Send to AWB →' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Resume in AWB →' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /YLO/ })).toBeNull();
  });
});
