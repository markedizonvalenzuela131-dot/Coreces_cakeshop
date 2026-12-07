// ============================================================================
// SweetCrumb Bakery - UI Components Exports
// ============================================================================

// Button
export { Button, LinkButton, IconButton, ButtonGroup, ToggleButton } from './Button';

// Input
export {
  Input,
  Textarea,
  Select,
  Checkbox,
  RadioGroup,
  Switch,
  FileInput,
  Label,
} from './Input';

// Card
export { Card, CardHeader, CardBody, CardFooter, ProductCard, StatCard } from './Card';

// Modal
export {
  Modal,
  ModalProvider,
  useModalContext,
  ConfirmModal,
  FormModal,
  AlertModal,
} from './Modal';

// Badge
export {
  Badge,
  StatusBadge,
  AvailabilityBadge,
  AccountStatusBadge,
  NotificationTypeBadge,
  Pill,
  CounterBadge,
} from './Badge';

// Table
export {
  Table,
  TablePagination,
  createProductColumns,
  createOrderColumns,
  createCustomerColumns,
  type ColumnDef,
  type Column,
  type TableProps,
} from './Table';

// Dropdown
export {
  DropdownMenu,
  SelectDropdown,
  MultiSelectDropdown,
  ActionMenu,
  type DropdownItem,
} from './Dropdown';

// Tabs
export {
  Tabs,
  TabPanels,
  TabPanel,
  TabsCompound,
  TabsList,
  TabTrigger,
  TabContent,
  useTabs,
  type TabItem,
} from './Tabs';

// Alert
export {
  Alert,
  InlineAlert,
  Toast,
  ToastContainer,
  Banner,
  type ToastProps,
} from './Alert';

// Avatar
export { Avatar, AvatarGroup, UserAvatarMenu } from './Avatar';

// Breadcrumb
export { Breadcrumb, AutoBreadcrumb, BreadcrumbWithActions } from './Breadcrumb';