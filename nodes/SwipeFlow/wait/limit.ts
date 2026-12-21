import {
	NodeOperationError,
	WAIT_INDEFINITELY,
	type IDataObject,
	type IExecuteFunctions,
} from 'n8n-workflow';

const SECONDS_PER_UNIT = { minutes: 60, hours: 60 * 60, days: 60 * 60 * 24 } as const;

export function waitOptionsOf(ctx: IExecuteFunctions): IDataObject {
	return ctx.getNodeParameter('waitOptions', 0, {}) as IDataObject;
}

export function configureWaitTill(ctx: IExecuteFunctions): Date {
	const limit = (waitOptionsOf(ctx).limitWaitTime as IDataObject | undefined)?.values as
		| IDataObject
		| undefined;
	if (!limit) return WAIT_INDEFINITELY;

	let waitTill: Date;
	if ((limit.limitType ?? 'afterTimeInterval') === 'afterTimeInterval') {
		const amount = (limit.resumeAmount ?? 1) as number;
		const unit = (limit.resumeUnit ?? 'hours') as keyof typeof SECONDS_PER_UNIT;
		waitTill = new Date(Date.now() + amount * SECONDS_PER_UNIT[unit] * 1000);
	} else {
		waitTill = new Date((limit.maxDateAndTime ?? '') as string);
	}

	if (Number.isNaN(waitTill.getTime())) {
		throw new NodeOperationError(ctx.getNode(), 'Could not configure Limit Wait Time', {
			description: 'The time limit is not a valid date',
		});
	}
	return waitTill;
}

/** Polling needs a deadline, or it would check forever, so it refuses to start without one. */
export function configurePollingLimit(ctx: IExecuteFunctions): Date {
	const waitTill = configureWaitTill(ctx);
	if (waitTill.getTime() === WAIT_INDEFINITELY.getTime()) {
		throw new NodeOperationError(ctx.getNode(), 'Polling needs a time limit', {
			description: 'Add Limit Wait Time under Options so that polling stops at a set time.',
		});
	}
	return waitTill;
}
