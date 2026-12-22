import { useEffect, useState } from 'react';
import { Box, Button, Icon, MenuItem, Select, TablePagination, TextField, Typography } from '@mui/material';
import { InputAdornment } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { Column, DataTable } from 'components/ui-component/DataTable';
import { useDebounce } from '../../hooks/useDebounce';
import { RideStatus, RideTimeRange, RideType, useRidesList } from 'graphql/queries/rides.queries';
import { useUrlParams } from 'hooks/useSearchParams';
import MainCard from 'components/ui-component/cards/MainCard';
import { SpaciousChipContainer } from 'components/ui-component/SpaciousChipContainer';
import RidePickupIcon from '../../assets/images/icons/pickup_icon.png';
import RideDropoffIcon from '../../assets/images/icons/destination_icon.png';
import { CustomPaginationActions } from 'components/ui-component/actionsComponent';
import RideToggleFilter from 'components/ui-component/RideToggleFilter';
const STATUS_COLORS: Record<RideStatus, 'warning' | 'success' | 'error' | 'default'> = {
    [RideStatus.ONGOING]: 'warning',
    [RideStatus.COMPLETED]: 'success',
    [RideStatus.CANCELLED]: 'error',
    [RideStatus.CONFIRMED]: 'default',
    [RideStatus.PICKUP]: 'warning',
    [RideStatus.PENDING]: 'default'
};

const TIME_RANGE_LABELS: Record<RideTimeRange, string> = {
    [RideTimeRange.LAST_24_HOURS]: 'Last 24 Hours',
    [RideTimeRange.LAST_7_DAYS]: 'Last 7 Days',
    [RideTimeRange.LAST_30_DAYS]: 'Last 30 Days'
};

interface RideRow {
    _id: string;
    rideUUId: string;
    rideStatus: RideStatus;
    rideType: RideType;
    bookingTime: string;
    pickupLocation?: { address?: string };
    dropoffLocation?: { address?: string };
    paymentDetails?: { totalAmount?: number };
    passenger?: { fullName?: string };
    driver?: { fullName?: string };
}

const RidesList = () => {
    const navigate = useNavigate();
    const { getParam, updateParams } = useUrlParams();
    const [limit, setLimit] = useState(10);

    // URL-derived filter/pagination state — single source of truth
    const status = getParam<RideStatus | ''>('status', '');
    const type = getParam<RideType | ''>('type', '');
    const timeRange = getParam<RideTimeRange>('timeRange', RideTimeRange.LAST_24_HOURS);
    const search = getParam<string>('search', '');
    const page = getParam<number>('page', 0, Number);

    // Local input state so typing doesn't rewrite the URL on every keystroke;
    // debounce feeds the URL/query instead.
    const [searchInput, setSearchInput] = useState(search);
    const debouncedSearch = useDebounce(searchInput, 400);

    useEffect(() => {
        if (debouncedSearch !== search) {
            updateParams({ search: debouncedSearch }, { resetKeys: ['page'] });
        }
        // Only re-run when the debounced value changes, not on every `search`/`updateParams` identity change
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    const { data, loading } = useRidesList({
        page,
        perPage: limit,
        status,
        type,
        timeRange,
        search: debouncedSearch
    });
    const total = data?.rides?.pagination?.total ?? 0;

    const rides: RideRow[] = data?.rides?.data ?? [];

    const setStatus = (value: RideStatus | '') => updateParams({ status: value }, { resetKeys: ['page'] });

    const setTimeRange = (value: RideTimeRange) => updateParams({ timeRange: value }, { resetKeys: ['page'] });

    const setPage = (value: number) => updateParams({ page: value });

    const columns: Column<RideRow>[] = [
        { key: 'rideId', header: 'RIDE ID', render: (row) => row.rideUUId },
        { key: 'passeger', header: 'PASSENGER', render: (row) => row.passenger?.fullName ?? '—' },
        { key: 'driver', header: 'DRIVER', render: (row) => row.driver?.fullName ?? '—' },
        {
            key: 'type',
            header: 'TYPE',
            render: (row) => {
                const isInstant = row.rideType === 'INSTANT';
                return (
                    <SpaciousChipContainer
                        label={isInstant ? 'Instant' : 'Scheduled'}
                        labelColor={isInstant ? '#2E9E3A' : '#6D28D9'}
                        color={isInstant ? 'success' : 'secondary'}
                        icon={isInstant ? <FlashOnIcon sx={{ fontSize: 14 }} /> : <AccessTimeIcon sx={{ fontSize: 14 }} />}
                        iconColor={isInstant ? '#2E9E3A' : '#6D28D9'}
                        backgroundColor={isInstant ? '#e3f9e6' : '#eae2f7'}
                        width={144}
                    />
                );
            }
        },
        {
            key: 'pickup',
            header: 'PICK UP',
            render: (row) => (
                <Box display="flex" alignItems="center" gap={1}>
                    <Icon>
                        {' '}
                        <img src={RidePickupIcon} alt="Pickup" width="10px" />
                    </Icon>
                    {row.pickupLocation?.address ?? '—'}
                </Box>
            )
        },
        {
            key: 'dropoff',
            header: 'DROP OFF',
            render: (row) => (
                <Box display="flex" alignItems="center" gap={1}>
                    <Icon>
                        {' '}
                        <img src={RideDropoffIcon} alt="Dropoff" width="21px" />
                    </Icon>
                    {row.dropoffLocation?.address ?? '—'}
                </Box>
            )
        },
        { key: 'price', header: 'PRICE', render: (row) => `Rs. ${row.paymentDetails?.totalAmount ?? 0}` },
        {
            key: 'time',
            header: 'BOOKING DATETIME',
            render: (row) => new Date(row.bookingTime).toLocaleString()
        },
        {
            key: 'status',
            header: 'STATUS',
            render: (row) => <SpaciousChipContainer label={row.rideStatus} color={STATUS_COLORS[row.rideStatus]} />
        },
        {
            key: 'action',
            header: 'ACTION',
            render: (row) => (
                <Button
                    size="small"
                    variant="contained"
                    sx={{
                        backgroundColor: 'secondary.main',
                        color: 'common.white',
                        '&:hover': {
                            backgroundColor: 'secondary.main'
                        }
                    }}
                    onClick={() => navigate(`/rides/${row._id}`)}
                >
                    View Details
                </Button>
            )
        }
    ];

    return (
        <Box>
            <MainCard
                sx={{
                    mb: '26px',
                    '& .MuiCardContent-root': {
                        px: '26px',
                        py: '13px'
                    }
                }}
            >
                {' '}
                <Box display="grid" gridTemplateColumns={{ xs: 'repeat(2, minmax(0, 1fr))', md: '3fr 1fr 1fr 1fr' }} gap={2}>
                    <TextField
                        placeholder="Search by Ride ID, Driver, Passenger name...."
                        size="small"
                        fullWidth
                        sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, minWidth: 0 }}
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon fontSize="small" color="disabled" />
                                </InputAdornment>
                            )
                        }}
                    />

                    {/* 1 part empty */}
                    <Box sx={{ display: { xs: 'none', md: 'block' } }} />

                    <Select
                        size="small"
                        fullWidth
                        value={status}
                        displayEmpty
                        onChange={(e) => setStatus(e.target.value as RideStatus | '')}
                    >
                        <MenuItem value="">All Status</MenuItem>
                        {Object.values(RideStatus).map((s) => (
                            <MenuItem key={s} value={s}>
                                {s.charAt(0) + s.slice(1).toLowerCase()}
                            </MenuItem>
                        ))}
                    </Select>

                    <Select size="small" fullWidth value={timeRange} onChange={(e) => setTimeRange(e.target.value as RideTimeRange)}>
                        {Object.entries(TIME_RANGE_LABELS).map(([value, label]) => (
                            <MenuItem key={value} value={value}>
                                {label}
                            </MenuItem>
                        ))}
                    </Select>
                </Box>
            </MainCard>

            <MainCard
                sx={{
                    '& .MuiCardContent-root': {
                        px: '0px',
                        py: '0px'
                    }
                }}
            >
                {' '}
                <Box
                    sx={{
                        px: { xs: 2, sm: 3 },
                        pt: 3,
                        pb: 2,
                        display: 'flex',
                        flexDirection: { xs: 'column', md: 'row' },
                        alignItems: { xs: 'flex-start', md: 'center' },
                        gap: { xs: 1, md: 2 }
                    }}
                >
                    <Typography variant="h3" fontWeight={500} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem', md: undefined } }}>
                        All Rides
                    </Typography>
                    {(import.meta.env.VITE_SUPPORTS_INSTANT ?? 'false') === 'true' && <RideToggleFilter />}
                </Box>
                <DataTable columns={columns} rows={rides} loading={loading} getRowKey={(row) => row._id} />
            </MainCard>

            <TablePagination
                component="div"
                count={total}
                page={page}
                rowsPerPage={limit}
                onPageChange={(_, newPage) => setPage(newPage)}
                onRowsPerPageChange={(e) => {
                    setLimit(parseInt(e.target.value, 10));
                    setPage(0);
                }}
                rowsPerPageOptions={[10, 25, 50]}
                ActionsComponent={CustomPaginationActions}
            />
        </Box>
    );
};

export default RidesList;
