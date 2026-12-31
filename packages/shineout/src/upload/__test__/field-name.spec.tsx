import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { util } from '@sheinx/hooks';
import Upload from '..';
import { mockXhr, uploadFile } from './util';

const variants = [
  ['Upload', Upload],
  ['Upload.Button', Upload.Button],
  ['Upload.Image', Upload.Image],
] as const;

describe.each(variants)('%s multipart field', (label, Component) => {
  const OriginalXHR = window.XMLHttpRequest;
  afterEach(() => {
    window.XMLHttpRequest = OriginalXHR;
    jest.restoreAllMocks();
  });

  it('skips the development warning in production', () => {
    const warning = jest.spyOn(util.devUseWarning, 'warn').mockImplementation(() => {});
    jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production' });
    render(<Component name='documents' />);
    expect(warning).not.toHaveBeenCalled();
  });

  it('preserves the development warning and suppresses it with an explicit field', () => {
    const warning = jest.spyOn(util.devUseWarning, 'warn').mockImplementation(() => {});
    const { rerender } = render(<Component name='documents' />);
    expect(warning).toHaveBeenCalledWith(
      label +
        ' 的 name="documents" 会作为上传请求 FormData 的字段名。如需保持默认字段名 "file"，请显式设置 htmlName="file"。',
    );
    warning.mockClear();
    rerender(<Component name='documents' htmlName='attachment' />);
    rerender(<Component name='file' />);
    expect(warning).not.toHaveBeenCalled();
  });

  it.each([
    [undefined, undefined, 'file'],
    ['documents', undefined, 'documents'],
    ['documents', 'attachment', 'attachment'],
    ['documents', 'file', 'file'],
  ] as const)('sends name=%s and htmlName=%s under %s', async (name, htmlName, expected) => {
    const xhr = mockXhr();
    jest.spyOn(util.devUseWarning, 'warn').mockImplementation(() => {});
    const { container } = render(
      <Component action='/upload' name={name} htmlName={htmlName} ignorePreview />,
    );
    const file = new File(['hello'], 'note.png', { type: 'image/png' });
    uploadFile(container, { files: [file] });
    await waitFor(() => expect(xhr.send).toHaveBeenCalledTimes(1));
    expect(xhr.open).toHaveBeenCalledWith('post', '/upload', true);
    const body: FormData = xhr.send.mock.calls[0][0];
    const fields: string[] = [];
    body.forEach((_, key) => fields.push(key));
    expect(fields).toEqual([expected]);
    expect(body.get(expected)).toBe(file);
  });
});
