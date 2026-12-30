import {addAbortListener} from 'node:events';

// Temporarily increase the maximum number of listeners on an eventEmitter
export const incrementMaxListeners = (eventEmitter, maxListenersIncrement, signal) => {
	const maxListeners = eventEmitter.getMaxListeners();
	if (maxListeners === 0 || maxListeners === Infinity) {
		return;
	}

	eventEmitter.setMaxListeners(maxListeners + maxListenersIncrement);
	addAbortListener(signal, () => {
		const restoredMaxListeners = eventEmitter.getMaxListeners() - maxListenersIncrement;

		// The caller may have made the limit unlimited or lowered it in the meantime.
		// Keep the current limit if restoring would throw or turn a finite limit into an unlimited one (0).
		if (restoredMaxListeners > 0) {
			eventEmitter.setMaxListeners(restoredMaxListeners);
		}
	});
};
