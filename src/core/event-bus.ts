import { DomainEvent, DomainTopic, EventHandler } from './types.js';

export class EventBus {
  private handlers = new Map<DomainTopic, Set<EventHandler>>();

  subscribe<T extends DomainTopic, P>(
    topic: T,
    handler: EventHandler<T, P>
  ): () => void {
    if (!this.handlers.has(topic)) {
      this.handlers.set(topic, new Set());
    }

    const set = this.handlers.get(topic)!;
    set.add(handler as EventHandler);

    return () => {
      set.delete(handler as EventHandler);
      if (set.size === 0) {
        this.handlers.delete(topic);
      }
    };
  }

  async publish<T extends DomainTopic, P>(event: DomainEvent<T, P>): Promise<void> {
    const set = this.handlers.get(event.topic);
    if (!set || set.size === 0) {
      return;
    }

    const promises = Array.from(set).map(async (handler) => {
      try {
        await handler(event);
      } catch (err) {
        console.error(`Error handling event on topic ${event.topic}:`, err);
      }
    });

    await Promise.allSettled(promises);
  }

  clearAll(): void {
    this.handlers.clear();
  }
}

// Global default singleton instance
export const globalEventBus = new EventBus();
