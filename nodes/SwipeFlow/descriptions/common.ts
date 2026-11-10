import type { IDisplayOptions, INodeProperties } from 'n8n-workflow';

export const V1 = { '@version': [1] } satisfies IDisplayOptions['show'];
export const V2 = { '@version': [{ _cnd: { gte: 2 } }] } satisfies IDisplayOptions['show'];

export function forV2(
	resource: string,
	operations?: string[],
	extra: Record<string, Array<string | number | boolean>> = {},
): IDisplayOptions {
	return {
		show: { ...V2, resource: [resource], ...(operations && { operation: operations }), ...extra },
	};
}

export function projectLocator(
	resource: string,
	operations: string[],
	description = 'The project to work in',
): INodeProperties {
	return { ...projectSelector(description), displayOptions: forV2(resource, operations) };
}

export function projectSelector(description = 'The project to work in'): INodeProperties {
	return {
		displayName: 'Project',
		name: 'projectId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		description,
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: { searchListMethod: 'searchProjects', searchable: true },
			},
			{
				displayName: 'By ID',
				name: 'id',
				type: 'string',
				placeholder: 'e.g. 0192f1a4-7c3e-7507-9f1f-6cd799439011',
			},
		],
	};
}

export function returnAllAndLimit(resource: string, operations: string[]): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			displayOptions: forV2(resource, operations),
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 50,
			description: 'Max number of results to return',
			displayOptions: forV2(resource, operations, { returnAll: [false] }),
		},
	];
}

export const CONTENT_TYPE_OPTIONS: INodeProperties['options'] = [
	{ name: 'Audio', value: 'audio', description: 'An audio URL or media reference' },
	{
		name: 'Carousel',
		value: 'carousel',
		description: 'Up to 20 image or video slides, as JSON',
	},
	{ name: 'HTML', value: 'html', description: 'HTML content' },
	{ name: 'Image', value: 'image', description: 'An image URL or media reference' },
	{ name: 'Text', value: 'text', description: 'Plain text or markdown' },
	{ name: 'Video', value: 'video', description: 'A video URL or media reference' },
];

const CAROUSEL_PLACEHOLDER = `{
  "items": [
    { "type": "image", "url": "media://<id>", "caption": "Front" },
    { "type": "video", "url": "https://example.com/clip.mp4" }
  ]
}`;

const MEDIA_REFERENCE_WHY =
	'<br><br><b>Why a media reference?</b><br>' +
	'Upload the file first with <b>Media → Upload</b> or <b>Import From URL</b>. ' +
	'SwipeFlow then keeps its own copy with the item and its versions, so what was approved stays viewable. ' +
	'A plain URL is loaded from its source each time, so the file can change, expire or go offline.';

export const CONTENT_HINT =
	'What the reviewer sees, depending on the Content Type:<br>' +
	'• <b>Text</b> and <b>HTML</b>: the content itself<br>' +
	'• <b>Image</b>, <b>video</b> and <b>audio</b>: a <code>media://&lt;id&gt;</code> reference (preferred) or an https URL<br>' +
	'• <b>Carousel</b>: JSON with 1 to 20 slides, each with a <code>type</code> and a <code>url</code>' +
	MEDIA_REFERENCE_WHY;

/**
 * The Content input, one property per kind of content so each gets its own size, example and
 * help. Their conditions do not overlap, so only one shows at a time.
 */
export function contentProperties(displayOptions: IDisplayOptions): INodeProperties[] {
	const base = { displayName: 'Content', name: 'content', required: true, default: '' } as const;
	return [
		{
			...base,
			type: 'string',
			typeOptions: { rows: 4 },
			placeholder: 'e.g. Hi team, here is this week’s update for your approval.',
			description:
				'The text the reviewer sees.<br>' +
				'• Markdown is supported<br>' +
				'• To show an uploaded image, use <code>![alt](media://&lt;id&gt;)</code>' +
				MEDIA_REFERENCE_WHY,
			displayOptions: withShow(displayOptions, { contentType: ['text'] }),
		},
		{
			...base,
			type: 'string',
			typeOptions: { rows: 6 },
			placeholder: 'e.g. <h2>Weekly update</h2><p>Here is this week’s draft.</p>',
			description:
				'The HTML the reviewer sees.<br>' +
				'• To show an uploaded image, use <code>&lt;img src="media://&lt;id&gt;"&gt;</code>' +
				MEDIA_REFERENCE_WHY,
			displayOptions: withShow(displayOptions, { contentType: ['html'] }),
		},
		{
			...base,
			type: 'string',
			placeholder: 'e.g. media://<id> or https://example.com/photo.jpg',
			description:
				'The file the reviewer sees: a <code>media://&lt;id&gt;</code> reference (preferred) or an https URL.' +
				MEDIA_REFERENCE_WHY,
			displayOptions: withShow(displayOptions, { contentType: ['image', 'video', 'audio'] }),
		},
		{
			...base,
			type: 'string',
			typeOptions: { rows: 8 },
			placeholder: CAROUSEL_PLACEHOLDER,
			description:
				'A carousel of 1 to 20 slides, as JSON: <code>{"items": [ … ]}</code><br><br>' +
				'Each slide has:<br>' +
				'• <code>type</code>: <code>image</code> or <code>video</code><br>' +
				'• <code>url</code>: a <code>media://&lt;id&gt;</code> reference (preferred) or an https URL<br>' +
				'• <code>caption</code> and <code>alt</code>: optional text' +
				MEDIA_REFERENCE_WHY,
			displayOptions: withShow(displayOptions, { contentType: ['carousel'] }),
		},
	];
}

/** Adds conditions to a node's base display options without dropping its existing ones. */
export function withShow(base: IDisplayOptions, extra: Record<string, unknown[]>): IDisplayOptions {
	return { show: { ...base.show, ...extra } } as IDisplayOptions;
}

/** Delivery mode, polling interval and time limit for an operation that waits on a decision. */
export function waitOptionsProperty(displayOptions: IDisplayOptions): INodeProperties {
	return {
		displayName: 'Options',
		name: 'waitOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions,
		options: [
			{
				displayName: 'Delivery Mode',
				name: 'deliveryMode',
				type: 'options',
				default: 'webhook',
				description: 'How n8n learns about the decision',
				options: [
					{
						name: 'Polling',
						value: 'polling',
						description:
							'Check SwipeFlow at an interval. Use when SwipeFlow cannot reach n8n. Holds a worker while waiting, and needs a Limit Wait Time.',
					},
					{
						name: 'Webhook',
						value: 'webhook',
						description:
							'SwipeFlow calls n8n when the decision is made. The execution does not hold a worker.',
					},
				],
			},
			{
				displayName: 'Limit Wait Time',
				name: 'limitWaitTime',
				type: 'fixedCollection',
				placeholder: 'Add Time Limit',
				typeOptions: { multipleValues: false },
				default: {
					values: { limitType: 'afterTimeInterval', resumeAmount: 1, resumeUnit: 'hours' },
				},
				description: 'Continue the workflow on Timed out if there is no decision by then',
				options: [
					{
						displayName: 'Values',
						name: 'values',
						values: [
							{
								displayName: 'Limit Type',
								name: 'limitType',
								type: 'options',
								default: 'afterTimeInterval',
								description: 'Sets how the wait time limit is defined',
								options: [
									{
										name: 'After Time Interval',
										value: 'afterTimeInterval',
										description: 'Waits for a certain amount of time',
									},
									{
										name: 'At Specified Time',
										value: 'atSpecifiedTime',
										description: 'Waits until a specific date and time',
									},
								],
							},
							{
								displayName: 'Amount',
								name: 'resumeAmount',
								type: 'number',
								typeOptions: { minValue: 0, numberPrecision: 2 },
								default: 1,
								description: 'The time to wait',
								displayOptions: { show: { limitType: ['afterTimeInterval'] } },
							},
							{
								displayName: 'Unit',
								name: 'resumeUnit',
								type: 'options',
								default: 'hours',
								description: 'Unit of the wait time',
								options: [
									{ name: 'Days', value: 'days' },
									{ name: 'Hours', value: 'hours' },
									{ name: 'Minutes', value: 'minutes' },
								],
								displayOptions: { show: { limitType: ['afterTimeInterval'] } },
							},
							{
								displayName: 'Max Date and Time',
								name: 'maxDateAndTime',
								type: 'dateTime',
								default: '',
								description: 'Continue the workflow at this time if there is still no decision',
								displayOptions: { show: { limitType: ['atSpecifiedTime'] } },
							},
						],
					},
				],
			},
			{
				displayName: 'Polling Interval (Minutes)',
				name: 'pollingIntervalMinutes',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 5,
				description:
					'Minutes between checks for a decision when Delivery Mode is Polling. Polling stops at the Limit Wait Time.',
			},
		],
	};
}
