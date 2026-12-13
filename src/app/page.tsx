import { getCooperationDataset } from '@/lib/firestore';
import DataTable from '@/components/DataTable';

export default async function Home() {
  const { documents, activities, jurusanProdiMap } = await getCooperationDataset();

  return (
    <main>
      <DataTable data={documents} activities={activities} jurusanProdiMap={jurusanProdiMap} />
    </main>
  );
}
