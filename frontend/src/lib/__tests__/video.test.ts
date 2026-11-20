import { videoFileProblem, VIDEO_MAX_BYTES } from '../video';

describe('videoFileProblem', () => {
  it('accepts short phone videos', () => {
    expect(videoFileProblem({ type: 'video/quicktime', size: 20e6 }, 30)).toBeNull();
    expect(videoFileProblem({ type: 'video/mp4', size: 1e6 }, null)).toBeNull();
  });
  it('refuses other types, big files and long clips', () => {
    expect(videoFileProblem({ type: 'image/png', size: 10 }, 1)).toMatch(/MP4/);
    expect(videoFileProblem({ type: 'video/mp4', size: VIDEO_MAX_BYTES + 1 }, 10)).toMatch(/50 MB/);
    expect(videoFileProblem({ type: 'video/webm', size: 10 }, 75)).toMatch(/60 seconds/);
  });
});
