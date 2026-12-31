import { Tokens as TokenType } from './token/type';
import CommonTokenMap, { CommonToken } from './token/token';
import { createVariables } from './token/variables';
import DarkTokens from './token/dark';
import setToken from './utils/token-setter';
import { setConfig } from './config';

import Alert from './alert/alert';
import { AlertTokens } from './alert/type';

import Avatar from './avatar/avatar';
import { AvatarTokens } from './avatar/type';

import Badge from './badge/badge';
import { BadgeTokens } from './badge/type';

import Breadcrumb from './breadcrumb/breadcrumb';
import { BreadcrumbTokens } from './breadcrumb/type';

import Button from './button/button';
import { ButtonTokens } from './button/type';

import Card from './card/card';
import { CardTokens } from './card/type';

import CardGroup from './card-group/card-group';
import { CardGroupTokens } from './card-group/type';

import Carousel from './carousel/carousel';
import { CarouselTokens } from './carousel/type';

import Cascader from './cascader/cascader';
import { CascaderTokens } from './cascader/type';

import Checkbox from './checkbox/checkbox';
import { CheckboxTokens } from './checkbox/type';

import Collapse from './collapse/collapse';
import { CollapseTokens } from './collapse/type';

import Common from './common/common';
import { CommonTokens } from './common/type';

import DatePicker from './date-picker/date-picker';
import { DatePickerTokens } from './date-picker/type';

import Descriptions from './descriptions/descriptions';
import { DescriptionsTokens } from './descriptions/type';

import Divider from './divider/divider';
import { DividerTokens } from './divider/type';

import Dropdown from './dropdown/dropdown';
import { DropdownTokens } from './dropdown/type';

import EditableArea from './editable-area/editable-area';
import { EditableAreaTokens } from './editable-area/type';

import Empty from './empty/empty';
import { EmptyTokens } from './empty/type';

import Form from './form/form';
import { FormTokens } from './form/type';

import Icon from './icon/icon';
import { IconTokens } from './icon/type';

import Image from './image/image';
import { ImageTokens } from './image/type';

import Input from './input/input';
import { InputTokens } from './input/type';

import Link from './link/link';
import { LinkTokens } from './link/type';

import List from './list/list';
import { ListTokens } from './list/type';

import Menu from './menu/menu';
import { MenuTokens } from './menu/type';

import Message from './message/message';
import { MessageTokens } from './message/type';

import Modal from './modal/modal';
import { ModalTokens } from './modal/type';

import Pagination from './pagination/pagination';
import { PaginationTokens } from './pagination/type';

import Popover from './popover/popover';
import { PopoverTokens } from './popover/type';

import Progress from './progress/progress';
import { ProgressTokens } from './progress/type';

import Radio from './radio/radio';
import { RadioTokens } from './radio/type';

import Rate from './rate/rate';
import { RateTokens } from './rate/type';

import Segmented from './segmented/segmented';
import { SegmentedTokens } from './segmented/type';

import Select from './select/select';
import { SelectTokens } from './select/type';

import Skeleton from './skeleton/skeleton';
import { SkeletonTokens } from './skeleton/type';

import Slider from './slider/slider';
import { SliderTokens } from './slider/type';

import Spin from './spin/spin';
import { SpinTokens } from './spin/type';

import Steps from './steps/steps';
import { StepsTokens } from './steps/type';

import Sticky from './sticky/sticky';
import { StickyTokens } from './sticky/type';

import Switch from './switch/switch';
import { SwitchTokens } from './switch/type';

import Table from './table/table';
import { TableTokens } from './table/type';

import Tabs from './tabs/tabs';
import { TabsTokens } from './tabs/type';

import Tag from './tag/tag';
import { TagTokens } from './tag/type';

import Textarea from './textarea/textarea';
import { TextareaTokens } from './textarea/type';

import Tooltip from './tooltip/tooltip';
import { TooltipTokens } from './tooltip/type';

import Transfer from './transfer/transfer';
import { TransferTokens } from './transfer/type';

import Tree from './tree/tree';
import { TreeTokens } from './tree/type';

import TreeSelect from './tree-select/tree-select';
import { TreeSelectTokens } from './tree-select/type';

import Upload from './upload/upload';
import { UploadTokens } from './upload/type';

export type ThemeTokens = AlertTokens &
  AvatarTokens &
  BadgeTokens &
  BreadcrumbTokens &
  ButtonTokens &
  CardTokens &
  CardGroupTokens &
  CarouselTokens &
  CascaderTokens &
  CheckboxTokens &
  CollapseTokens &
  CommonTokens &
  DatePickerTokens &
  DescriptionsTokens &
  DividerTokens &
  DropdownTokens &
  EditableAreaTokens &
  EmptyTokens &
  FormTokens &
  IconTokens &
  ImageTokens &
  InputTokens &
  LinkTokens &
  ListTokens &
  MenuTokens &
  MessageTokens &
  ModalTokens &
  PaginationTokens &
  PopoverTokens &
  ProgressTokens &
  RadioTokens &
  RateTokens &
  SegmentedTokens &
  SelectTokens &
  SkeletonTokens &
  SliderTokens &
  SpinTokens &
  StepsTokens &
  StickyTokens &
  SwitchTokens &
  TableTokens &
  TabsTokens &
  TagTokens &
  TextareaTokens &
  TooltipTokens &
  TransferTokens &
  TreeTokens &
  TreeSelectTokens &
  UploadTokens;

// Keep raw aliases available to consumers of the named export. Builds using
// only the CSS variables can skip constructing this intermediate object.
const ComponentTokenMap: ThemeTokens = /* @__PURE__ */ (() => ({
  ...Alert,
  ...Avatar,
  ...Badge,
  ...Breadcrumb,
  ...Button,
  ...Card,
  ...CardGroup,
  ...Carousel,
  ...Cascader,
  ...Checkbox,
  ...Collapse,
  ...Common,
  ...DatePicker,
  ...Descriptions,
  ...Divider,
  ...Dropdown,
  ...EditableArea,
  ...Empty,
  ...Form,
  ...Icon,
  ...Image,
  ...Input,
  ...Link,
  ...List,
  ...Menu,
  ...Message,
  ...Modal,
  ...Pagination,
  ...Popover,
  ...Progress,
  ...Radio,
  ...Rate,
  ...Segmented,
  ...Select,
  ...Skeleton,
  ...Slider,
  ...Spin,
  ...Steps,
  ...Sticky,
  ...Switch,
  ...Table,
  ...Tabs,
  ...Tag,
  ...Textarea,
  ...Tooltip,
  ...Transfer,
  ...Tree,
  ...TreeSelect,
  ...Upload,
}))();

const componentGroups: Partial<ThemeTokens>[] = [
  Alert,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardGroup,
  Carousel,
  Cascader,
  Checkbox,
  Collapse,
  Common,
  DatePicker,
  Descriptions,
  Divider,
  Dropdown,
  EditableArea,
  Empty,
  Form,
  Icon,
  Image,
  Input,
  Link,
  List,
  Menu,
  Message,
  Modal,
  Pagination,
  Popover,
  Progress,
  Radio,
  Rate,
  Segmented,
  Select,
  Skeleton,
  Slider,
  Spin,
  Steps,
  Sticky,
  Switch,
  Table,
  Tabs,
  Tag,
  Textarea,
  Tooltip,
  Transfer,
  Tree,
  TreeSelect,
  Upload,
];
const Tokens: ThemeTokens = createVariables(CommonTokenMap, componentGroups);

export type { TokenType };
export * from './hooks';
export { getTokenName } from './utils/css-var';
export * from './utils/css-var';
export { CommonToken, CommonTokenMap, ComponentTokenMap, DarkTokens, setToken, setConfig };

export default Tokens;
