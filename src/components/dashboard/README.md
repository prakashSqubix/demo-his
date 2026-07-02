# Dashboard Module

Comprehensive dashboard configuration and viewing system with role-based access control, dynamic card management, and real-time preview capabilities.

## Features

- **Card Catalog**: Browse and search available dashboard cards
- **Dynamic Configuration**: Add, remove, and reorder cards with drag-and-drop
- **Input Forms**: Auto-generated forms based on card input schemas
- **Real-time Preview**: Preview card data before saving
- **Multi-level Dashboards**: Support for user, facility, and tenant level dashboards
- **Role-based Access**: Permission-aware sidebar and features
- **Responsive Design**: Mobile-friendly layouts
- **Accessibility**: Full keyboard navigation and ARIA support

## Architecture

### Components

#### `DashboardSidebar`
Role-aware navigation sidebar with permission-based item visibility.

**Props**: None (uses auth context)

**Features**:
- Dynamic menu items based on user permissions
- Tooltips for disabled items
- Active route highlighting

#### `CardCatalog`
Displays available cards with search and filter capabilities.

**Props**:
```typescript
{
  cards: CardCatalogItem[];
  onAddCard: (card: CardCatalogItem) => void;
  isLoading?: boolean;
}
```

**Features**:
- Search by name/description
- Filter by card type
- Add button for each card

#### `ConfiguredCardList`
Draggable list of configured cards with reorder controls.

**Props**:
```typescript
{
  cards: LocalConfiguredCard[];
  selectedCardId: string | null;
  onSelectCard: (card: LocalConfiguredCard) => void;
  onRemoveCard: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
}
```

**Features**:
- Visual reordering with up/down buttons
- Keyboard navigation (Arrow keys)
- Edit and remove actions
- Selection highlighting

#### `CardInputForm`
Dynamic form generator based on input schema.

**Props**:
```typescript
{
  inputSchema?: InputSchema;
  initialValues: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
  onPreview?: () => void;
}
```

**Supported Field Types**:
- `string`: Text input
- `number`: Number input with min/max
- `boolean`: Checkbox
- `date`: Date picker
- `select`: Dropdown
- `multiselect`: Multi-select dropdown

#### `CardPreview`
Displays preview of card with resolved data.

**Props**:
```typescript
{
  cardName: string;
  previewData: PreviewResponse | null;
  isLoading: boolean;
  error: string | null;
}
```

**Features**:
- Shows input parameters used
- Displays resolved data
- Timezone information
- Loading and error states

#### `ConfirmationModal`
Reusable confirmation dialog.

**Props**:
```typescript
{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive';
}
```

### Pages

#### `/dashboard` - DashboardViewer
Main dashboard view showing configured cards with resolved data.

**Features**:
- Grid layout of cards
- Refresh functionality
- Navigate to configuration
- Shows dashboard metadata (level, updated time, tag ID)

#### `/dashboard/config` - DashboardConfig
Configuration page for managing dashboard cards.

**Layout**:
- Left: Card Catalog (240px)
- Center: Configured Cards (384px)
- Right: Input Form & Preview (flex)

**Features**:
- Add cards from catalog
- Reorder cards
- Edit card inputs
- Real-time preview (debounced 500ms)
- Save/Reset/Preview actions
- Dirty state tracking
- Level selection (user/facility/tenant)

#### `/dashboard/admin/all` - DashboardAdmin
Admin view showing all dashboards across levels.

**Features**:
- Tabbed interface (User/Facility/Tenant)
- View all configured dashboards
- Admin-only access

### API Integration

#### Endpoints Used

```typescript
GET /dashboard/all-card-data
// Returns: CardCatalogItem[]

POST /dashboard/configure-dashboard
// Body: { cards: ConfiguredCardInput[], level: DashboardLevel }
// Returns: DashboardConfigResponse

PATCH /dashboard/update-dashboard
// Body: { cards: ConfiguredCardInput[], level: DashboardLevel }
// Returns: { data: DashboardConfigResponse }

GET /dashboard/get-dashboard
// Returns: Dashboard (with resolved cards)

GET /dashboard/get-all-dashboards
// Returns: AllDashboardsResponse (admin only)

GET /dashboard/get-dashboard-by-id/:id
// Returns: Dashboard

POST /dashboard/preview
// Body: { cardId, inputValue, level }
// Returns: PreviewResponse
```

#### Type Definitions

See `src/types/dashboard.ts` for complete type definitions.

### State Management

The dashboard module uses React hooks for state management:

- **Local State**: Component-level state for UI interactions
- **API State**: React Query for server state (optional, currently using direct API calls)
- **Auth Context**: User permissions and role information

### Data Flow

1. **Load Catalog**: Fetch available cards on mount
2. **Load Existing**: Fetch current dashboard configuration
3. **Add Card**: Add card to local state, mark dirty
4. **Edit Input**: Update card input values, trigger debounced preview
5. **Preview**: Call preview API with current input values
6. **Save**: POST (new) or PATCH (existing) dashboard configuration
7. **Refresh**: Reload dashboard data from server

### Permissions

The module uses the `DASHBOARD` permission module:

- `READ`: View dashboards
- `WRITE`: Configure dashboards

Admin users (role: 'admin' or 'ADMIN') have access to:
- All dashboards view
- Audit logs (coming soon)

### Accessibility

- **Keyboard Navigation**: Full keyboard support for all interactions
- **ARIA Labels**: Proper labeling for screen readers
- **Focus Management**: Logical tab order
- **Semantic HTML**: Proper heading hierarchy and landmarks
- **Color Contrast**: WCAG AA compliant

### Responsive Design

- **Desktop** (>1024px): Three-column layout
- **Tablet** (768-1024px): Two-column layout, stacked preview
- **Mobile** (<768px): Single column, stacked layout

### Testing

#### Unit Tests

Located in `src/components/dashboard/__tests__/`

Run with:
```bash
npm run test
```

**Coverage**:
- CardInputForm validation
- ConfiguredCardList reordering
- Component rendering
- User interactions

#### E2E Tests

Located in `tests/dashboard-config.spec.ts`

Run with:
```bash
npx playwright test
```

**Scenarios**:
- Add card from catalog
- Edit card inputs
- Preview changes
- Reorder cards
- Save configuration
- View dashboard

### Error Handling

- **Network Errors**: Toast notifications with error messages
- **Validation Errors**: Inline form validation
- **Preview Errors**: Graceful fallback when preview unavailable
- **401/403**: Redirect to login or show unauthorized message

### Performance Optimizations

- **Debounced Preview**: 500ms debounce on input changes
- **Optimistic UI**: Immediate local updates, server confirmation
- **Lazy Loading**: Components loaded on demand
- **Memoization**: React.memo for expensive components

## Usage Examples

### Adding a New Card Type

1. Backend: Add card to catalog with input schema
2. Frontend: No changes needed (dynamic form generation)

### Custom Card Rendering

Extend `DashboardViewer` to add custom rendering logic:

```typescript
const renderCardData = (card: ResolvedCard) => {
  switch (card.type) {
    case 'custom-chart':
      return <CustomChartComponent data={card.data} />;
    default:
      return <DefaultCardRenderer data={card.data} />;
  }
};
```

### Adding New Dashboard Level

1. Update `DashboardLevel` type in `src/types/dashboard.ts`
2. Add option to level selector in `DashboardConfig`
3. Update backend to support new level

## Future Enhancements

- [ ] Drag-and-drop reordering (react-beautiful-dnd)
- [ ] Card templates and presets
- [ ] Dashboard sharing and export
- [ ] Advanced filtering and grouping
- [ ] Real-time data updates (WebSocket)
- [ ] Dashboard versioning and history
- [ ] Audit log viewer
- [ ] Custom card builder UI
- [ ] Dashboard analytics

## Troubleshooting

### Preview Not Working

- Check if backend supports `/dashboard/preview` endpoint
- Verify input values are valid
- Check network tab for API errors

### Cards Not Saving

- Verify user has WRITE permission for DASHBOARD module
- Check facilityId is being sent as string
- Verify backend accepts the payload format

### Sidebar Items Disabled

- Check user permissions in auth context
- Verify role assignment
- Check `usePermissions` hook implementation

## Contributing

When adding new features:

1. Update type definitions in `src/types/dashboard.ts`
2. Add API functions in `src/api/modules/dashboard.ts`
3. Create reusable components in `src/components/dashboard/`
4. Add unit tests for new components
5. Update E2E tests for new workflows
6. Update this README

## License

Internal use only - Part of FHIR HMIS system
