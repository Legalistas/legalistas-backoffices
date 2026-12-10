import EditorDocumento from "@/components/escritos/EditorDocumento";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	return <EditorDocumento key={id} tipo="escrito" id={Number(id)} />;
}
