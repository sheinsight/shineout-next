import React, { useState } from 'react';
import { util } from '@sheinx/hooks';

import { UploadProps } from './upload.type';

export interface DropProps
  extends Pick<UploadProps<any>, 'drop' | 'accept' | 'disabled' | 'multiple'> {
  dropData?: any;
  onDrop?: (files: File[], index: number) => void;
  className?: string;
  children?: React.ReactNode;
  beforeDrop?: (e: React.DragEvent) => Promise<FileList>;
}
const useDrop = (props: DropProps) => {
  const enabled = props.drop && !props.disabled;
  // 每次启用都使用新的标记，避免上一次的 dragover 延迟提交后恢复高亮。
  const target = React.useMemo(() => (enabled ? {} : null), [enabled]);
  const [over, setOver] = useState<object | null>(null);

  const handleFileDrop = async (e: React.DragEvent) => {
    const { accept, multiple, beforeDrop, onDrop, dropData } = props;
    let files: FileList;
    if (beforeDrop && util.isFunc(beforeDrop)) {
      files = await beforeDrop(e);
    } else {
      files = e.dataTransfer.files;
    }
    const filter = accept
      ? (Array.prototype.filter.call(files, (f: File) => util.attrAccept(f, accept)) as File[])
      : Array.from(files);
    if (!filter || filter.length === 0) return;
    if (onDrop) onDrop(multiple ? filter : [filter[0]], dropData);
  };

  const handleDrag = (e: React.DragEvent) => {
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    setOver(e.type === 'dragover' ? target : null);
    if (e.type === 'drop') handleFileDrop(e);
  };

  const getDropProps = () => {
    return {
      onDragOver: handleDrag,
      onDragLeave: handleDrag,
      onDrop: handleDrag,
    };
  };

  return {
    isOver: !!target && over === target,
    getDropProps,
  };
};

const Drop = (props: DropProps) => {
  const { isOver, getDropProps } = useDrop(props);
  if (!props.drop) return <>{props.children}</>;
  return (
    <span
      {...getDropProps()}
      className={props.className}
      {...util.getDataAttribute({ dragover: isOver ? 'true' : 'false' })}
    >
      {props.children}
    </span>
  );
};

export default Drop;
