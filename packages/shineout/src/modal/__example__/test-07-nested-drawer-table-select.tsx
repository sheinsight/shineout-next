/**
 * cn - Modal > Drawer > Table > Select 嵌套场景
 * en - Modal > Drawer > Table > Select nested
 */
import React, { useState } from 'react';
import { Modal, Drawer, Button, Table, Select, Divider } from 'shineout';

interface RowData {
  id: number;
  name: string;
  status?: string;
  tags?: string[];
}

const statusOptions = ['Pending', 'Running', 'Success', 'Failed', 'Cancelled'];
const tagOptions = Array.from({ length: 30 }, (_, i) => `Tag ${i + 1}`);

const initialData: RowData[] = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  name: `Task ${i + 1}`,
}));

const App: React.FC = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [data, setData] = useState<RowData[]>(initialData);

  const updateRow = (id: number, patch: Partial<RowData>) => {
    setData((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const columns = [
    { title: 'ID', render: 'id', width: 60 },
    { title: 'Name', render: 'name', width: 120 },
    {
      title: 'Status (单选)',
      width: 200,
      render: (d: RowData) => (
        <Select
          width={160}
          clearable
          data={statusOptions}
          popoverProps={{
            getPopupContainer: () => document.getElementById('test-target-modal-container') as HTMLElement,
          }}
          keygen
          placeholder='Select status'
          value={d.status}
          onChange={(v) => updateRow(d.id, { status: v })}
        />
      ),
    },
    {
      title: 'Tags (多选)',
      width: 260,
      render: (d: RowData) => (
        <Select
          multiple
          width={220}
          compressed
          data={tagOptions}
          keygen
          placeholder='Select tags'
          value={d.tags || []}
          onChange={(v) => updateRow(d.id, { tags: v })}
        />
      ),
    },
    {
      title: 'Status (absolute)',
      width: 200,
      render: (d: RowData) => (
        <Select
          width={160}
          data={statusOptions}
          keygen
          placeholder='absolute'
          value={d.status}
          onChange={(v) => updateRow(d.id, { status: v })}
        />
      ),
    },
  ];

  return (
    <div>
      <Button mode='outline' onClick={() => setModalVisible(true)}>
        Open Modal
      </Button>

      <Modal
        visible={modalVisible}
        width={500}
        title='Modal'
        onClose={() => setModalVisible(false)}
        footer={<Button onClick={() => setModalVisible(false)}>Close</Button>}
      >
        <p>在 Modal 中打开 Drawer，Drawer 内的 Table 某几列渲染 Select，检查弹出层的位置、层级、裁剪和滚动跟随。</p>
        <Button type='primary' onClick={() => setDrawerVisible(true)}>
          Open Drawer
        </Button>

        <div id="test-target-modal-container"></div>

        <Drawer
          fullScreen
          visible={drawerVisible}
          width={800}
          title='Drawer'
          container={() => document.getElementById('test-target-modal-container')}
          onClose={() => setDrawerVisible(false)}
          footer={<Button onClick={() => setDrawerVisible(false)}>Close Drawer</Button>}
        >
          <Table<RowData, any>
            data={data}
            keygen='id'
            columns={columns}
            height={400}
            fixed='both'
            bordered
          />
          <div style={{ marginTop: 16 }}>
            <p>下方 Select 靠近 Drawer 底部，用于检查弹出层向上展开的情况：</p>
            <Select data={statusOptions} keygen width={200} placeholder='Select' />
          </div>
        </Drawer>
      </Modal>

      <Divider />

      <OffsetPopupDemo />
    </div>
  );
};

/**
 * 复现：Select 弹出层挂载到不在视口原点的容器（如挂载到 Modal 内部）时，
 * 触发器在容器左侧，弹出层应与触发器左边对齐，而不是贴到容器左边缘。
 * 修复前：弹出层 left 被回退为 auto，相对触发器向右偏移（偏移量 = 容器左边 - 触发器左边）。
 */
const OFFSET_TARGET_ID = 'test-07-offset-popup-target';

const OffsetPopupDemo: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [innerVisible, setInnerVisible] = useState(false);

  return (
    <div>
      <p>场景二：Select 弹出层挂载到 Modal 内部、且触发器位于挂载容器左侧（检查弹出层是否与触发器左对齐）</p>
      <Button mode='outline' onClick={() => setVisible(true)}>
        Open Modal (offset popup)
      </Button>

      <Modal
        visible={visible}
        width={600}
        title='Modal'
        onClose={() => setVisible(false)}
        footer={<Button onClick={() => setVisible(false)}>Close</Button>}
      >
        <Button type='primary' onClick={() => setInnerVisible(true)}>
          Open inner (fullScreen)
        </Button>

        <section>
          {/* 挂载容器：位于 Modal body 内，左边缘不在视口原点 */}
          <div id={OFFSET_TARGET_ID} />
        </section>

        <Modal
          fullScreen
          visible={innerVisible}
          title='inner'
          container={() => document.getElementById(OFFSET_TARGET_ID)}
          onClose={() => setInnerVisible(false)}
          footer={<Button onClick={() => setInnerVisible(false)}>Close inner</Button>}
        >
          <p>下方 Select 的触发器在挂载容器左侧，弹出层应与触发器左边对齐：</p>
          <div style={{ paddingLeft: 0 }}>
            <Select
              width={160}
              data={statusOptions}
              keygen
              placeholder='请选择'
              absolute={() => document.getElementById(OFFSET_TARGET_ID)}
            />
          </div>
        </Modal>
      </Modal>
    </div>
  );
};

export default App;
