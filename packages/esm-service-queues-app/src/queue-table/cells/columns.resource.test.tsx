import React from 'react';
import { render, renderHook } from '@testing-library/react';
import { getDefaultsFromConfigSchema, useConfig } from '@openmrs/esm-framework';
import { expect, it, vi } from 'vitest';
import { type ConfigObject, configSchema, defaultColumnConfig } from '../../config-schema';
import { type QueueEntry } from '../../types';
import { useColumns } from './columns.resource';

it('resolves inherited and explicit queue numbers without modifying the column configuration', () => {
  const inherited = { ...defaultColumnConfig, visitQueueNumberAttributeUuid: null };
  const config = {
    ...getDefaultsFromConfigSchema<ConfigObject>(configSchema),
    visitQueueNumberAttributeUuid: 'second',
    queueTables: {
      columnDefinitions: [
        { id: 'inherited', columnType: 'queue-number', config: inherited },
        {
          id: 'fixed',
          columnType: 'queue-number',
          config: { ...defaultColumnConfig, visitQueueNumberAttributeUuid: 'first' },
        },
      ],
      tableDefinitions: [{ columns: ['inherited', 'fixed'], appliedTo: null }],
    },
  } as ConfigObject;
  const entry = {
    visit: {
      attributes: [
        { attributeType: { uuid: 'first' }, value: '12' },
        { attributeType: { uuid: 'second' }, value: '34' },
      ],
    },
  } as QueueEntry;
  vi.mocked(useConfig<ConfigObject>).mockReturnValue(config);
  const { result } = renderHook(() => useColumns('queue', 'waiting'));
  const [inheritedColumn, fixedColumn] = result.current;

  expect(inherited.visitQueueNumberAttributeUuid).toBeNull();
  expect(inheritedColumn.getFilterableValue(entry)).toBe('34');
  expect(fixedColumn.getFilterableValue(entry)).toBe('12');
  const { container } = render(<inheritedColumn.CellComponent queueEntry={entry} />);
  expect(container).toHaveTextContent(/^34$/);
});
