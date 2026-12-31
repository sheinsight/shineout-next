import { useRef, useState } from 'react';
import { util } from '@sheinx/hooks';
import { UploadProps } from './upload.type';

const useUploadCommon = (
  props: Pick<UploadProps<any>, 'rules' | 'name' | 'htmlName'>,
  component: 'Upload' | 'Upload.Button' | 'Upload.Image',
) => {
  // upload validate sync to form
  const [_count, setCount] = useState(0);
  const { current: context } = useRef<{ customRule?: any }>({});
  const rules = [...(props.rules || [])];
  if (context.customRule) {
    rules.push(context.customRule);
  }
  const validateHook = (r: any) => {
    context.customRule = r;
    setCount((c) => c + 1);
  };

  // useFieldCommon 会移除表单的 name，提前保存它以兼容 v2 的 FormData 字段名。
  const { name, htmlName } = props;
  if (
    !htmlName &&
    typeof name === 'string' &&
    name !== 'file' &&
    process.env.NODE_ENV !== 'production'
  ) {
    util.devUseWarning.warn(
      `${component} 的 name="${name}" 会作为上传请求 FormData 的字段名。如需保持默认字段名 "file"，请显式设置 htmlName="file"。`,
    );
  }

  return {
    htmlName: htmlName ?? (typeof name === 'string' ? name : undefined),
    validateHook,
    rules,
  };
};

export default useUploadCommon;
