import { getCooperationDataset } from '@/lib/firestore';
import DataTable from '@/components/DataTable';

export default async function Home() {
  const { documents, activities, pengajuan, jurusanProdiMap } = await getCooperationDataset();

  return (
    <main>
      <DataTable data={documents} activities={activities} pengajuan={pengajuan} jurusanProdiMap={jurusanProdiMap} />
    </main>
  );
}
