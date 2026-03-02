export class EventBus<EventMap extends object> {
  private listeners: { [K in keyof EventMap]?: Array<(payload: EventMap[K]) => void> } = {};

  on<K extends keyof EventMap>(eventName: K, callback: (payload: EventMap[K]) => void): () => void {
    const current = this.listeners[eventName] ?? [];
    this.listeners[eventName] = [...current, callback];

    return () => {
      const next = this.listeners[eventName]?.filter((item) => item !== callback) ?? [];
      this.listeners[eventName] = next;
    };
  }

  emit<K extends keyof EventMap>(eventName: K, payload: EventMap[K]): void {
    const callbacks = this.listeners[eventName] ?? [];
    callbacks.forEach((callback) => callback(payload));
  }
}
