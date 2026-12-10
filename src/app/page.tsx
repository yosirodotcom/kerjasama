import { getCooperationDataset } from '@/lib/firestore';
import DataTable from '@/components/DataTable';

export default async function Home() {
  const { documents, jurusanProdiMap } = await getCooperationDataset();

  return (
    <main>
      <DataTable data={documents} jurusanProdiMap={jurusanProdiMap} />
    </main>
  );
}
