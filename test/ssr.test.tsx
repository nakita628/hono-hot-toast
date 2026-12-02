// @vitest-environment node
import { Hono } from 'hono';
import { describe, expect, it } from 'vite-plus/test';
import { Toaster } from '../src';

describe('server rendering', () => {
  it('renders an empty toaster container with its <style> element', async () => {
    const app = new Hono().get('/', (c) =>
      c.html(
        <html lang="en">
          <body>
            <Toaster position="bottom-right" />
          </body>
        </html>
      )
    );

    const response = await app.request('/');
    const html = await response.text();
    expect(html).toContain('data-hht-toaster=""');
    expect(html).toContain('<style id="hono-hot-toast">');
    expect(html).toContain('position:fixed');
  });
});
