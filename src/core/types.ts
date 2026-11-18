export type DomainTopic =
  | 'order.created'
  | 'order.updated'
  | 'order.paid'
  | 'kds.bumped'
  | 'inventory.deducted'
  | 'stock.depleted'
  | 'batch.expired';

export interface DomainEvent<T extends DomainTopic = DomainTopic, P = any> {
  topic: T;
  timestamp: string;
  payload: P;
}

export type EventHandler<T extends DomainTopic = DomainTopic, P = any> = (
  event: DomainEvent<T, P>
) => void | Promise<void>;
