import { screenMetadata } from '#workspace/screen-metadata';
type Metadata=typeof screenMetadata;
type LocalId<M extends Metadata[keyof Metadata]>=M['componentIds'][number] | M['productComponents'][keyof M['productComponents']][number & keyof M['productComponents'][keyof M['productComponents']]];
// Public compatibility type: local IDs are derived from the owning descriptor.
export type ComponentId={ [S in keyof Metadata]: `${S}.${LocalId<Metadata[S]> & string}` }[keyof Metadata];
export function assertComponentId(id:string):asserts id is ComponentId{
    const dot=id.indexOf('.'),screenId=id.slice(0,dot),local=id.slice(dot+1);
    const screen=Object.hasOwn(screenMetadata,screenId)?screenMetadata[screenId as keyof Metadata]:undefined;
    if(!screen||dot<0||![...screen.componentIds,...Object.values(screen.productComponents).flat()].includes(local as never))throw Error('Unknown component ID: '+id);
}
