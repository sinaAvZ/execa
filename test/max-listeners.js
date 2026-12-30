import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import process from 'node:process';
import test from 'node:test';
import {setImmediate} from 'node:timers/promises';
import {incrementMaxListeners} from '../lib/utils/max-listeners.js';

// Errors thrown by abort listeners are reported as uncaught exceptions
const abortWithoutErrors = async controller => {
	const errors = [];
	const onError = error => {
		errors.push(error);
	};

	process.on('uncaughtException', onError);
	try {
		controller.abort();
		await setImmediate();
	} finally {
		process.removeListener('uncaughtException', onError);
	}

	assert.deepEqual(errors, []);
};

test('Restore the maximum number of listeners', () => {
	const emitter = new PassThrough();
	emitter.setMaxListeners(10);
	const first = new AbortController();
	const second = new AbortController();

	incrementMaxListeners(emitter, 2, first.signal);
	incrementMaxListeners(emitter, 2, second.signal);
	assert.equal(emitter.getMaxListeners(), 14);

	second.abort();
	assert.equal(emitter.getMaxListeners(), 12);
	first.abort();
	assert.equal(emitter.getMaxListeners(), 10);
});

for (const unlimited of [0, Infinity]) {
	test(`Do not change an initially unlimited number of listeners (${unlimited})`, () => {
		const emitter = new PassThrough();
		emitter.setMaxListeners(unlimited);
		const controller = new AbortController();

		incrementMaxListeners(emitter, 2, controller.signal);
		assert.equal(emitter.getMaxListeners(), unlimited);
		controller.abort();
		assert.equal(emitter.getMaxListeners(), unlimited);
	});

	test(`Preserve unlimited listeners set before cleanup (${unlimited})`, async () => {
		const emitter = new PassThrough();
		emitter.setMaxListeners(10);
		const controller = new AbortController();

		incrementMaxListeners(emitter, 2, controller.signal);
		emitter.setMaxListeners(unlimited);
		await abortWithoutErrors(controller);
		assert.equal(emitter.getMaxListeners(), unlimited);
	});
}

for (const [lowered, expected] of [[1, 1], [2, 2], [3, 1]]) {
	test(`Handle a maximum number of listeners lowered to ${lowered} before cleanup`, async () => {
		const emitter = new PassThrough();
		emitter.setMaxListeners(10);
		const controller = new AbortController();

		incrementMaxListeners(emitter, 2, controller.signal);
		emitter.setMaxListeners(lowered);
		await abortWithoutErrors(controller);
		assert.equal(emitter.getMaxListeners(), expected);
	});
}
