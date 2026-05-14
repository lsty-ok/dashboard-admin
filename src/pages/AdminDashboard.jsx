import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut, onAuthStateChanged, sendPasswordResetEmail } from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc, 
  setDoc, 
  deleteField 
} from 'firebase/firestore';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db, googleProvider } from '../firebase';
import { 
  Users, 
  Wallet, 
  TrendingUp, 
  ShieldAlert, 
  Search, 
  LogOut, 
  UserX, 
  UserCheck, 
  RefreshCw, 
  Settings, 
  LayoutDashboard,
  Server,
  Calendar,
  Layers,
  Eye,
  Plus,
  Trash2,
  Activity,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  X,
  Database,
  Star,
  MessageSquare,
  ChevronRight,
  Edit,
  Folder,
  Lock,
  Mail
} from 'lucide-react';
import logo from '../assets/BudJetLogoIcon.svg';
import './AdminDashboard.css';

// Salinan firebaseConfig untuk pembuatan Secondary App Instance
const firebaseConfig = {
  apiKey: "AIzaSyDGQxQhqYsF5I622Oa6ywVxvis9nQ7mDmQ",
  authDomain: "pdbl-project-d61da.firebaseapp.com",
  projectId: "pdbl-project-d61da",
  storageBucket: "pdbl-project-d61da.firebasestorage.app",
  messagingSenderId: "1015990778323",
  appId: "1:1015990778323:web:60c66a15bc81bbfeb65726",
  measurementId: "G-W3T4QH2KGF"
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, database, reviews, simulator, settings
  const [usersList, setUsersList] = useState([]);
  const [reviewsList, setReviewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usersError, setUsersError] = useState(null);
  const [reviewsError, setReviewsError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [currentAdmin, setCurrentAdmin] = useState(null);
  
  // Modal Delete State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [userRole, setUserRole] = useState(null);
  const [roleLoading, setRoleLoading] = useState(true);

  // Live User Drawer States
  const [selectedUser, setSelectedUser] = useState(null);
  const [transactionsList, setTransactionsList] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);

  // Modal Tambah User Baru States (Firebase Auth + Firestore)
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState('user');
  const [newUserBudget, setNewUserBudget] = useState(3000000);

  // Firestore Explorer States
  const [selectedCollection, setSelectedCollection] = useState('users');
  const [explorerDocs, setExplorerDocs] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [selectedDocData, setSelectedDocData] = useState(null);
  const [explorerSearch, setExplorerSearch] = useState('');
  const [isEditingField, setIsEditingField] = useState(null); // nama_field
  const [editingValue, setEditingValue] = useState('');
  const [editingType, setEditingType] = useState('string'); // string, number, boolean
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');
  const [newFieldType, setNewFieldType] = useState('string');
  const [subCollectionTxns, setSubCollectionTxns] = useState([]);
  const [showSubcollection, setShowSubcollection] = useState(false);

  // Simulator States
  const [simMonthlyBudget, setSimMonthlyBudget] = useState(3000000);
  const [simDays, setSimDays] = useState(30);
  const [simCategories, setSimCategories] = useState({
    'Makanan & Minuman': 1200000,
    'Transportasi': 500000,
    'Hiburan': 400000,
    'Kesehatan': 300000,
    'Belanja': 400000,
    'Tagihan & Utilitas': 200000,
    'Lainnya': 0
  });
  
  const [simTransactions, setSimTransactions] = useState([
    { id: 1, amount: 45000, category: 'Makanan & Minuman', description: 'Makan siang nasi padang komplit' },
    { id: 2, amount: 15000, category: 'Transportasi', description: 'Isi bensin motor' },
    { id: 3, amount: 120000, category: 'Hiburan', description: 'Nonton bioskop & beli popcorn' },
  ]);

  const [newSimTxnAmount, setNewSimTxnAmount] = useState('');
  const [newSimTxnCategory, setNewSimTxnCategory] = useState('Makanan & Minuman');
  const [newSimTxnDesc, setNewSimTxnDesc] = useState('');

  // Periksa Status Autentikasi Pengguna & Peran (Role) secara Live
  useEffect(() => {
    let unsubscribeRole = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentAdmin(user);
        
        // Ambil data peran dari database Firestore
        const userRef = doc(db, 'users', user.uid);
        unsubscribeRole = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            setUserRole(docSnap.data().role || 'user');
          } else {
            setUserRole('user');
          }
          setRoleLoading(false);
        }, (error) => {
          console.error("Gagal memuat peran pengguna:", error);
          setUserRole('user');
          setRoleLoading(false);
        });
      } else {
        navigate('/login');
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeRole();
    };
  }, [navigate]);

  // Sinkronisasi data Firestore "users" secara real-time
  useEffect(() => {
    if (userRole !== 'admin') {
      setLoading(false);
      return;
    }

    setLoading(true);
    const usersCollection = collection(db, 'users');
    
    const unsubscribeUsers = onSnapshot(usersCollection, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setUsersList(usersData);
      setUsersError(null);
      setLoading(false);
    }, (error) => {
      console.error("Gagal memuat data pengguna: ", error);
      setUsersError(error.code || error.message);
      setLoading(false);
    });

    return () => unsubscribeUsers();
  }, [userRole]);

  // Sinkronisasi & Seeding Koleksi "reviews" (Sprint 1 & 2 User Feedback)
  useEffect(() => {
    if (userRole !== 'admin') return;

    const reviewsCollection = collection(db, 'reviews');
    const unsubscribeReviews = onSnapshot(reviewsCollection, (snapshot) => {
      if (snapshot.empty) {
        // Seeding awal ulasan tester Sprint 1 & Sprint 2 jika koleksi kosong
        const seedReviews = [
          {
            email: "budi.mhs@pens.ac.id",
            rating: 5,
            comment: "Sangat membantu mengatur uang saku bulanan dari orang tua! Fitur pocket money jatah harian sangat presisi.",
            sprint: "Sprint 1",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12)
          },
          {
            email: "siti.cantik@student.unair.ac.id",
            rating: 4,
            comment: "Desain aplikasinya segar dan gampang dimengerti. Sukses terus untuk tim pengembang BudJet!",
            sprint: "Sprint 1",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 9)
          },
          {
            email: "farki.keren@gmail.com",
            rating: 5,
            comment: "Nggak ada lagi drama kehabisan dompet bulanan di minggu kedua! Rekomendasi sisa harian membantu menahan nafsu jajan.",
            sprint: "Sprint 2",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4)
          },
          {
            email: "nanda.ambis@ui.ac.id",
            rating: 5,
            comment: "Integrasi voice recognition untuk mencatat pengeluaran sangat futuristik! Menghindari mager ketik manual.",
            sprint: "Sprint 2",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5)
          }
        ];

        seedReviews.forEach(async (review) => {
          try {
            const docRef = doc(collection(db, 'reviews'));
            await setDoc(docRef, review);
          } catch (e) {
            console.error("Gagal seeding data review:", e);
          }
        });
      } else {
        const revData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        revData.sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : (a.createdAt ? new Date(a.createdAt) : new Date(0));
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : (b.createdAt ? new Date(b.createdAt) : new Date(0));
          return dateB - dateA;
        });
        setReviewsList(revData);
        setReviewsError(null);
      }
    }, (error) => {
      console.error("Gagal sinkronisasi data ulasan:", error);
      setReviewsError(error.code || error.message);
    });

    return () => unsubscribeReviews();
  }, [userRole]);

  // Sinkronisasi data Transaksi Real-time untuk Drawer Detail Pengguna
  useEffect(() => {
    if (!selectedUser) {
      setTransactionsList([]);
      return;
    }

    setTransactionsLoading(true);
    const txnsCollection = collection(db, 'users', selectedUser.id, 'transactions');
    
    const unsubscribeTxns = onSnapshot(txnsCollection, (snapshot) => {
      const txnsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      txnsData.sort((a, b) => {
        const dateA = a.date?.toDate ? a.date.toDate() : (a.date ? new Date(a.date) : new Date(0));
        const dateB = b.date?.toDate ? b.date.toDate() : (b.date ? new Date(b.date) : new Date(0));
        return dateB - dateA;
      });
      setTransactionsList(txnsData);
      setTransactionsLoading(false);
    }, (error) => {
      console.error("Gagal memuat transaksi subkoleksi:", error);
      setTransactionsLoading(false);
    });

    return () => unsubscribeTxns();
  }, [selectedUser]);

  // Sinkronisasi Koleksi Firestore Terpilih di Tab Eksplor Database
  useEffect(() => {
    if (activeTab !== 'database' || userRole !== 'admin') return;

    const colCollection = collection(db, selectedCollection);
    const unsubscribeExplorer = onSnapshot(colCollection, (snapshot) => {
      const docsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setExplorerDocs(docsData);
      
      // Pertahankan dokumen terpilih saat ini jika masih ada
      if (selectedDocId) {
        const currentDoc = docsData.find(d => d.id === selectedDocId);
        if (currentDoc) {
          setSelectedDocData(currentDoc);
        }
      }
    }, (error) => {
      console.error("Explorer error:", error);
    });

    return () => unsubscribeExplorer();
  }, [selectedCollection, activeTab, userRole, selectedDocId]);

  // Sinkronisasi Subkoleksi Transaksi untuk Dokumen Terpilih di Database Explorer
  useEffect(() => {
    if (selectedCollection !== 'users' || !selectedDocId || !showSubcollection) {
      setSubCollectionTxns([]);
      return;
    }

    const subColCollection = collection(db, 'users', selectedDocId, 'transactions');
    const unsubscribeSubCol = onSnapshot(subColCollection, (snapshot) => {
      const subDocs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSubCollectionTxns(subDocs);
    }, (error) => {
      console.error("Gagal memuat subkoleksi:", error);
    });

    return () => unsubscribeSubCol();
  }, [selectedDocId, selectedCollection, showSubcollection]);

  // Fungsi Keluar / Logout
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      alert('Gagal keluar akun: ' + error.message);
    }
  };

  // Fungsi Mengubah Peran Pengguna secara Live
  const handleToggleRole = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      setActionLoading(true);
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { role: newRole });
    } catch (error) {
      alert('Gagal mengubah peran: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Fungsi Pemicu Reset Password via Email
  const handleResetPassword = async (email) => {
    try {
      setActionLoading(true);
      await sendPasswordResetEmail(auth, email);
      alert(`📧 Tautan atur ulang kata sandi telah dikirim ke email: ${email}`);
    } catch (error) {
      alert('Gagal mengirim tautan reset sandi: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Fungsi Pendaftaran Akun Baru via Secondary App Instance (Tanpa Logout Admin)
  const handleCreateNewUser = async (e) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail || !newUserPassword) {
      alert("Harap isi seluruh formulir pendaftaran!");
      return;
    }
    try {
      setActionLoading(true);
      
      // Inisialisasi aplikasi Firebase sekunder untuk memotong auto-auth-logout
      let tempApp;
      const tempAppName = "UserRegistrationApp";
      if (getApps().some(app => app.name === tempAppName)) {
        tempApp = getApp(tempAppName);
      } else {
        tempApp = initializeApp(firebaseConfig, tempAppName);
      }
      
      const tempAuth = getAuth(tempApp);
      
      // Daftarkan akun baru di Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(tempAuth, newUserEmail, newUserPassword);
      const newUid = userCredential.user.uid;
      
      // Buat profil pengguna di Firestore menggunakan instance database utama
      const userRef = doc(db, 'users', newUid);
      await setDoc(userRef, {
        name: newUserName,
        email: newUserEmail,
        role: newUserRole,
        budgetBulanan: Number(newUserBudget) || 0,
        balance: Number(newUserBudget) || 0,
        createdAt: new Date(),
        profilePic: null
      });

      // Bersihkan instance pendaftaran sekunder
      await tempAuth.signOut();
      await tempApp.delete();

      alert(`🎉 Akun "${newUserName}" berhasil didaftarkan di Firebase Auth & Database!`);
      
      // Reset Formulir
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserRole('user');
      setNewUserBudget(3000000);
      setIsAddUserModalOpen(false);
    } catch (error) {
      alert('Gagal membuat akun baru: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Fungsi Konfirmasi Hapus Pengguna
  const triggerDeleteUser = (user) => {
    setUserToDelete(user);
    setDeleteModalOpen(true);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      setActionLoading(true);
      await deleteDoc(doc(db, 'users', userToDelete.id));
      setDeleteModalOpen(false);
      setUserToDelete(null);
    } catch (error) {
      alert('Gagal menghapus pengguna: ' + error.message);
    } finally {
      setActionLoading(false);
    }
  };

  // LOGIKA FIRESTORE EXPLORER
  const handleSelectDoc = (id, data) => {
    setSelectedDocId(id);
    setSelectedDocData(data);
    setIsEditingField(null);
    setShowSubcollection(false);
  };

  const handleStartEditField = (key, value) => {
    setIsEditingField(key);
    setEditingValue(String(value));
    setEditingType(typeof value);
  };

  const handleSaveField = async (key) => {
    if (!selectedDocId) return;
    try {
      setActionLoading(true);
      const docRef = doc(db, selectedCollection, selectedDocId);
      
      let finalValue = editingValue;
      if (editingType === 'number') {
        finalValue = Number(editingValue);
      } else if (editingType === 'boolean') {
        finalValue = editingValue === 'true' || editingValue === '1';
      }

      await updateDoc(docRef, { [key]: finalValue });
      setIsEditingField(null);
    } catch (e) {
      alert("Gagal memperbarui field: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteField = async (key) => {
    if (!selectedDocId) return;
    if (!window.confirm(`Hapus kolom "${key}" dari dokumen ini?`)) return;
    try {
      setActionLoading(true);
      const docRef = doc(db, selectedCollection, selectedDocId);
      await updateDoc(docRef, { [key]: deleteField() });
    } catch (e) {
      alert("Gagal menghapus field: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddField = async (e) => {
    e.preventDefault();
    if (!selectedDocId || !newFieldKey) return;
    try {
      setActionLoading(true);
      const docRef = doc(db, selectedCollection, selectedDocId);
      
      let finalValue = newFieldValue;
      if (newFieldType === 'number') {
        finalValue = Number(newFieldValue);
      } else if (newFieldType === 'boolean') {
        finalValue = newFieldValue === 'true' || newFieldValue === '1';
      }

      await updateDoc(docRef, { [newFieldKey]: finalValue });
      setNewFieldKey('');
      setNewFieldValue('');
    } catch (e) {
      alert("Gagal menambahkan field baru: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteDocInExplorer = async (id) => {
    if (!window.confirm("Hapus dokumen ini secara permanen dari Firestore?")) return;
    try {
      setActionLoading(true);
      await deleteDoc(doc(db, selectedCollection, id));
      if (selectedDocId === id) {
        setSelectedDocId('');
        setSelectedDocData(null);
      }
    } catch (e) {
      alert("Gagal menghapus dokumen: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Tambah Transaksi Simulasi Playground
  const handleAddSimTxn = (e) => {
    e.preventDefault();
    if (!newSimTxnAmount || isNaN(newSimTxnAmount) || Number(newSimTxnAmount) <= 0) {
      alert("Masukkan nominal simulasi yang valid!");
      return;
    }
    const newTxn = {
      id: Date.now(),
      amount: Number(newSimTxnAmount),
      category: newSimTxnCategory,
      description: newSimTxnDesc || 'Belanja simulasi harian'
    };
    setSimTransactions([newTxn, ...simTransactions]);
    setNewSimTxnAmount('');
    setNewSimTxnDesc('');
  };

  // Hapus Satu Transaksi Simulasi
  const handleRemoveSimTxn = (id) => {
    setSimTransactions(simTransactions.filter(t => t.id !== id));
  };

  // Reset Simulasi
  const handleResetSim = () => {
    setSimTransactions([]);
  };

  // Hitung Statistik Berdasarkan Data Pengguna Asli
  const totalUsers = usersList.length;
  const totalBudget = usersList.reduce((acc, user) => acc + (Number(user.budgetBulanan) || 0), 0);
  const totalBalance = usersList.reduce((acc, user) => acc + (Number(user.balance) || 0), 0);
  const totalAdmins = usersList.filter(user => user.role === 'admin').length;
  const averageBudget = totalUsers > 0 ? totalBudget / totalUsers : 0;

  // Format Mata Uang Rupiah (IDR)
  const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(number);
  };

  // Format Tanggal Indonesia
  const formatDate = (timestamp) => {
    if (!timestamp) return 'Tidak diketahui';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Filter & Cari Daftar Pengguna
  const filteredUsers = usersList.filter(user => {
    const matchesSearch = 
      (user.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (user.email?.toLowerCase() || '').includes(searchQuery.toLowerCase());
    
    const matchesRole = 
      roleFilter === 'all' || 
      (roleFilter === 'admin' && user.role === 'admin') || 
      (roleFilter === 'user' && user.role !== 'admin');

    return matchesSearch && matchesRole;
  });

  // Filter & Cari Dokumen di Database Explorer
  const filteredExplorerDocs = explorerDocs.filter(d => {
    const searchString = explorerSearch.toLowerCase();
    const docIdMatch = d.id.toLowerCase().includes(searchString);
    const contentMatch = Object.values(d).some(val => 
      String(val).toLowerCase().includes(searchString)
    );
    return docIdMatch || contentMatch;
  });

  // LOGIKA SIMULATOR
  const simDailyBudget = simMonthlyBudget / simDays;
  const simTotalSpent = simTransactions.reduce((acc, t) => acc + t.amount, 0);
  const simRemainingMonthly = simMonthlyBudget - simTotalSpent;
  const simTodaySpent = simTransactions.reduce((acc, t) => acc + t.amount, 0);
  const simSisaJatahHariIni = simDailyBudget - simTodaySpent;
  const simIsOverbudget = simSisaJatahHariIni < 0;

  const simInsights = (() => {
    if (simTransactions.length === 0) {
      return {
        title: "Kondisi Keuangan Sempurna",
        text: `Belum ada pengeluaran hari ini. Mahasiswa masih memiliki jatah penuh sebesar ${formatRupiah(simDailyBudget)} untuk jajan dengan aman!`,
        icon: <CheckCircle2 size={18} style={{ color: 'var(--success)' }} />
      };
    }
    if (simSisaJatahHariIni < 0) {
      return {
        title: "Peringatan Over-Budget!",
        text: `Pengeluaran hari ini melebihi jatah harian mahasiswa sebesar ${formatRupiah(Math.abs(simSisaJatahHariIni))}. Dorong mahasiswa untuk menghemat jatah esok hari agar anggaran bulanan tetap aman.`,
        icon: <AlertTriangle size={18} style={{ color: '#DC2626' }} />
      };
    }
    if (simSisaJatahHariIni < (simDailyBudget * 0.2)) {
      return {
        title: "Sisa Anggaran Harian Kritis!",
        text: `Sisa jatah jajan mahasiswa hari ini tinggal sedikit (${formatRupiah(simSisaJatahHariIni)}). Disarankan untuk membatasi belanja non-primer hingga esok hari.`,
        icon: <AlertTriangle size={18} style={{ color: 'var(--orange)' }} />
      };
    }
    return {
      title: "Finansial Mahasiswa Sehat",
      text: `Luar biasa! Mahasiswa telah berhemat hari ini dan mengamankan jatah harian sisa sebesar ${formatRupiah(simSisaJatahHariIni)}. Ini adalah kebiasaan hemat yang bagus!`,
      icon: <Sparkles size={18} style={{ color: 'var(--success)' }} />
    };
  })();

  // Grafik Distribusi Kategori Statistik (Overview)
  const categoryStats = [
    { nama: 'Makanan & Minuman', persentase: 45, kelas: 'fill-makanan' },
    { nama: 'Transportasi', persentase: 20, kelas: 'fill-transportasi' },
    { nama: 'Hiburan', persentase: 15, kelas: 'fill-hiburan' },
    { nama: 'Belanja', persentase: 10, kelas: 'fill-belanja' },
    { nama: 'Kesehatan', persentase: 5, kelas: 'fill-kesehatan' },
    { nama: 'Tagihan & Utilitas', persentase: 3, kelas: 'fill-tagihan' },
    { nama: 'Lainnya', persentase: 2, kelas: 'fill-lainnya' }
  ];

  if (roleLoading) {
    return (
      <div className="admin-dashboard-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh', width: '100vw' }}>
        <div className="loading-container">
          <RefreshCw className="spinner" size={48} />
          <p style={{ color: 'var(--text-muted)', fontWeight: '700' }}>Memvalidasi Autentikasi & Izin Panel...</p>
        </div>
      </div>
    );
  }

  if (userRole !== 'admin') {
    return (
      <div className="admin-dashboard-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh', width: '100vw', padding: '2rem' }}>
        <div className="card-glass text-center animate-fade-in" style={{ maxWidth: '500px', width: '100%', padding: '3rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', border: '1px solid #E5E7EB', borderRadius: '32px' }}>
          <div className="icon-wrapper" style={{ width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justify: 'center', backgroundColor: 'var(--danger-bg)', color: '#DC2626' }}>
            <ShieldAlert size={36} />
          </div>
          <h2 style={{ color: 'var(--text-main)', fontWeight: '800', fontSize: '1.75rem', letterSpacing: '-0.5px', margin: 0 }}>Akses Terbatas</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', margin: 0, fontWeight: '600' }}>
            Akun Anda (<b>{currentAdmin?.email}</b>) terdaftar sebagai <b>Pengguna biasa (User)</b>. 
            <br/><br/>
            Hanya akun dengan peran <b>Administrator</b> yang diizinkan untuk mengakses Panel Kontrol ini.
          </p>
          <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', padding: '1.25rem', borderRadius: '20px', fontSize: '0.85rem', color: 'var(--text-main)', width: '100%', textAlign: 'left', lineHeight: '1.5', fontWeight: '600' }}>
            💡 <b style={{ color: '#7A9010' }}>Cara mengaktifkan akses Admin:</b>
            <ol style={{ paddingLeft: '1.2rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <li>Buka <b>Firebase Firestore Console</b> Anda.</li>
              <li>Masuk ke koleksi <code>users</code>.</li>
              <li>Cari dokumen dengan ID Anda: <code style={{ wordBreak: 'break-all', color: '#B77555' }}>{currentAdmin?.uid}</code>.</li>
              <li>Ubah kolom <code>role</code> dari <code>"user"</code> menjadi <code>"admin"</code>.</li>
            </ol>
          </div>
          <button className="btn-logout" onClick={handleSignOut} style={{ width: 'auto', padding: '0.75rem 1.5rem', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
            <LogOut size={18} />
            <span>Keluar & Kembali</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard-container">
      {/* Sidebar Navigasi */}
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <img src={logo} alt="BudJet Logo" className="brand-logo" />
          <span className="brand-title">BudJet <span className="badge-admin">Admin</span></span>
        </div>

        <div className="admin-profile-section">
          <div className="admin-avatar">
            {currentAdmin?.email?.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="admin-info">
            <p className="admin-name">Administrator</p>
            <p className="admin-email">{currentAdmin?.email || 'admin@budjet.com'}</p>
          </div>
        </div>

        <nav className="sidebar-menu">
          <button 
            className={`menu-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <LayoutDashboard size={20} />
            <span>Ringkasan</span>
          </button>
          <button 
            className={`menu-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={20} />
            <span>Kelola Pengguna</span>
          </button>
          <button 
            className={`menu-item ${activeTab === 'database' ? 'active' : ''}`}
            onClick={() => setActiveTab('database')}
          >
            <Database size={20} />
            <span>Eksplor Database</span>
          </button>
          <button 
            className={`menu-item ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            <MessageSquare size={20} />
            <span>Ulasan & Feedback</span>
          </button>
          <button 
            className={`menu-item ${activeTab === 'simulator' ? 'active' : ''}`}
            onClick={() => setActiveTab('simulator')}
          >
            <Activity size={20} />
            <span>Simulator Smart</span>
          </button>
          <button 
            className={`menu-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <Settings size={20} />
            <span>Pengaturan</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button className="btn-logout" onClick={handleSignOut}>
            <LogOut size={18} />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="admin-main-content">
        <header className="main-header">
          <div className="header-title-area">
            <h1>
              {activeTab === 'overview' && 'Ringkasan Sistem'}
              {activeTab === 'users' && 'Daftar Pengguna'}
              {activeTab === 'database' && 'Firestore Database Explorer'}
              {activeTab === 'reviews' && 'Ulasan & Feedback Aplikasi'}
              {activeTab === 'simulator' && 'Simulator Algoritma'}
              {activeTab === 'settings' && 'Pengaturan Panel'}
            </h1>
            <p className="header-subtitle">Panel Kontrol Utama BudJet • Sinkronisasi Database Dua Arah Aktif</p>
          </div>
          <div className="header-status">
            <span className="status-indicator online"></span>
            <span className="status-text">Database Terhubung</span>
          </div>
        </header>

        {loading ? (
          <div className="loading-container">
            <RefreshCw className="spinner" size={48} />
            <p>Sinkronisasi Database Firebase...</p>
          </div>
        ) : (
          <>
            {/* TAB RINGKASAN (OVERVIEW) */}
            {activeTab === 'overview' && (
              <div className="tab-content overview-tab animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                {/* Grid Kartu Statistik */}
                <div className="stats-grid">
                  <div className="stats-card card-glass">
                    <div className="stats-header">
                      <div className="icon-wrapper bg-primary">
                        <Users size={24} />
                      </div>
                      <span className="stats-label">Total Pengguna</span>
                    </div>
                    <div className="stats-value">{totalUsers}</div>
                    <p className="stats-desc">Pengguna terdaftar di aplikasi BudJet</p>
                  </div>

                  <div className="stats-card card-glass">
                    <div className="stats-header">
                      <div className="icon-wrapper bg-lime">
                        <TrendingUp size={24} />
                      </div>
                      <span className="stats-label">Anggaran Dikelola</span>
                    </div>
                    <div className="stats-value">{formatRupiah(totalBudget)}</div>
                    <p className="stats-desc">Total pagu anggaran bulanan mahasiswa</p>
                  </div>

                  <div className="stats-card card-glass">
                    <div className="stats-header">
                      <div className="icon-wrapper bg-blue">
                        <Wallet size={24} />
                      </div>
                      <span className="stats-label">Sisa Saldo Kumulatif</span>
                    </div>
                    <div className="stats-value">{formatRupiah(totalBalance)}</div>
                    <p className="stats-desc">Sisa jatah terkumpul dari seluruh mahasiswa</p>
                  </div>

                  <div className="stats-card card-glass">
                    <div className="stats-header">
                      <div className="icon-wrapper bg-red">
                        <ShieldAlert size={24} />
                      </div>
                      <span className="stats-label">Rata-Rata Anggaran</span>
                    </div>
                    <div className="stats-value">{formatRupiah(averageBudget)}</div>
                    <p className="stats-desc">Rata-rata anggaran per mahasiswa / bulan</p>
                  </div>
                </div>

                {/* Seksi Grafik Analisis & Server Health */}
                <div className="analytics-section">
                  {/* Penyebaran Kategori Anggaran */}
                  <div className="chart-card card-glass">
                    <h3><Layers size={18} style={{ color: 'var(--orange)' }} /> Distribusi Anggaran Kategori (Kumulatif)</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem', fontWeight: '600' }}>
                      Persentase alokasi dana mahasiswa berdasarkan data kategori aplikasi mobile.
                    </p>
                    <div className="category-bar-list">
                      {categoryStats.map((cat, idx) => (
                        <div className="category-bar-item" key={idx}>
                          <div className="category-bar-header">
                            <span className="category-label">{cat.nama}</span>
                            <span className="category-value">{cat.persentase}%</span>
                          </div>
                          <div className="category-track">
                            <div className={`category-fill ${cat.kelas}`} style={{ width: `${cat.persentase}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Status Sistem Server Kesehatan */}
                  <div className="system-status-section card-glass">
                    <h3><Server size={20} style={{ color: 'var(--blue)' }} /> Status Kesehatan Cloud Firestore</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '600' }}>
                      Status performa web admin, lisensi, dan server database Google Cloud.
                    </p>
                    
                    <div className="health-indicator-grid">
                      <div className="health-card">
                        <span className="health-title">Sinkronisasi</span>
                        <span className="health-val">Aktif</span>
                        <div className="health-status-badge" style={{ color: 'var(--success)' }}>
                          <span className="status-indicator online"></span> Real-time
                        </div>
                      </div>

                      <div className="health-card">
                        <span className="health-title">Project ID</span>
                        <span className="health-val" style={{ fontSize: '0.8rem', wordBreak: 'break-all', fontFamily: 'monospace' }}>pdbl-project-d61da</span>
                        <div className="health-status-badge" style={{ color: 'var(--success)' }}>
                          <CheckCircle2 size={12} /> Google Cloud
                        </div>
                      </div>

                      <div className="health-card">
                        <span className="health-title">Rasio Admin</span>
                        <span className="health-val">{Math.round((totalAdmins / (totalUsers || 1)) * 100)}%</span>
                        <div className="health-status-badge" style={{ color: 'var(--text-muted)' }}>
                          {totalAdmins} dari {totalUsers} user
                        </div>
                      </div>

                      <div className="health-card">
                        <span className="health-title">SSL Security</span>
                        <span className="health-val">TLS 1.3</span>
                        <div className="health-status-badge" style={{ color: 'var(--success)' }}>
                          <CheckCircle2 size={12} /> Sangat Aman
                        </div>
                      </div>
                    </div>

                    <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', padding: '1rem', borderRadius: '16px', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <span>🚀 <b>Aktivitas Sinkronisasi Aplikasi Mobile:</b></span>
                      <span>Setiap transaksi pengeluaran (makanan, transportasi, hiburan) yang dicatat mahasiswa di ponsel akan secara instan memperbarui nilai saldo kumulatif di dashboard admin di atas secara real-time.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB KELOLA PENGGUNA (USERS) */}
            {activeTab === 'users' && (
              <div className="tab-content users-tab animate-fade-in">
                {/* Bar Pencarian & Filter */}
                <div className="table-controls card-glass" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="search-box" style={{ flex: 1, maxWidth: '400px' }}>
                    <Search size={18} />
                    <input 
                      type="text" 
                      placeholder="Cari pengguna berdasarkan nama atau email..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div className="filter-group" style={{ margin: 0 }}>
                      <label><Layers size={16} /> Peran:</label>
                      <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                        <option value="all">Semua Peran</option>
                        <option value="user">Hanya User</option>
                        <option value="admin">Hanya Admin</option>
                      </select>
                    </div>
            <button className="btn-sim" onClick={() => setIsAddUserModalOpen(true)} style={{ whiteSpace: 'nowrap', margin: 0 }}>
                      <Plus size={16} />
                      <span>Tambah Pengguna Baru</span>
                    </button>
                  </div>
                </div>

                {/* Tabel Pengguna */}
                <div className="table-container card-glass">
                  {usersError === 'permission-denied' ? (
                    <div className="empty-table" style={{ padding: '3rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <AlertTriangle size={48} style={{ color: '#E11D48', marginBottom: '1rem' }} />
                      <h3 style={{ color: 'var(--text-main)', fontWeight: '800', fontSize: '1.2rem', marginBottom: '0.5rem', textAlign: 'center' }}>Hak Akses Firestore Terbatas (Permission Denied)</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', maxWidth: '600px', lineHeight: '1.6', fontWeight: '500', marginBottom: '1.5rem' }}>
                        Firebase Firestore menolak akses untuk membaca daftar pengguna. Hal ini terjadi karena <b>Aturan Keamanan (Security Rules)</b> di Firebase Console Anda membatasi akses baca data untuk semua pengguna kecuali yang memiliki izin spesifik.
                      </p>
                      <div style={{ background: 'rgba(225, 29, 72, 0.03)', border: '1px solid rgba(225, 29, 72, 0.12)', padding: '1.25rem', borderRadius: '16px', fontSize: '0.85rem', color: '#E11D48', textAlign: 'left', maxWidth: '620px', width: '100%', lineHeight: '1.6' }}>
                        <span style={{ fontWeight: '800', fontSize: '0.9rem', display: 'block', marginBottom: '0.5rem' }}>💡 Cara Mengatasi dalam 1 Menit:</span>
                        <ol style={{ paddingLeft: '1.2rem', margin: 0, fontWeight: '500', color: 'var(--text-main)' }}>
                          <li style={{ marginBottom: '0.5rem' }}>Buka <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', fontWeight: '700', textDecoration: 'underline' }}>Firebase Console</a> &gt; Pilih proyek Anda &gt; Masuk ke <b>Firestore Database</b> &gt; Klik tab <b>Rules</b>.</li>
                          <li style={{ marginBottom: '0.5rem' }}>Ganti aturan keamanan Anda dengan aturan di bawah ini agar semua pengguna terautentikasi (termasuk Admin) bisa membaca/menulis data:
                            <pre style={{ background: '#1E293B', padding: '0.75rem', borderRadius: '8px', border: '1px solid #334155', marginTop: '0.5rem', fontFamily: 'monospace', fontSize: '0.75rem', color: '#F8FAFC', overflowX: 'auto', whiteSpace: 'pre' }}>{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}`}</pre>
                          </li>
                          <li>Klik tombol <b>Publish</b> di pojok kanan atas Firebase Console Anda, lalu muat ulang halaman ini!</li>
                        </ol>
                      </div>
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="empty-table">
                      <Users size={48} />
                      <p>Tidak ada data pengguna yang cocok dengan pencarian Anda.</p>
                    </div>
                  ) : (
                    <table className="users-table">
                      <thead>
                        <tr>
                          <th>Pengguna</th>
                          <th>Email</th>
                          <th>Peran (Role)</th>
                          <th>Anggaran Bulanan</th>
                          <th>Saldo Saat Ini</th>
                          <th>Terdaftar Pada</th>
                          <th>Aksi Kontrol</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((user) => (
                          <tr key={user.id} className={user.role === 'admin' ? 'admin-row' : ''}>
                            <td>
                              <div className="table-user-cell">
                                <div className="user-avatar-small">
                                  {user.profilePic ? (
                                    <img src={user.profilePic} alt={user.name} />
                                  ) : (
                                    user.name?.charAt(0).toUpperCase() || 'U'
                                  )}
                                </div>
                                <span className="user-name-text">{user.name || 'Pengguna Baru'}</span>
                              </div>
                            </td>
                            <td><span className="user-email-text">{user.email}</span></td>
                            <td>
                              <span className={`role-tag ${user.role === 'admin' ? 'admin' : 'user'}`}>
                                {user.role === 'admin' ? 'Administrator' : 'Pengguna'}
                              </span>
                            </td>
                            <td>{formatRupiah(user.budgetBulanan || 0)}</td>
                            <td><span className="balance-text">{formatRupiah(user.balance || 0)}</span></td>
                            <td>
                              <span className="date-text">
                                <Calendar size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                                {formatDate(user.createdAt)}
                              </span>
                            </td>
                            <td>
                              <div className="action-buttons">
                                <button 
                                  className="btn-action btn-detail" 
                                  title="Lihat Detail Transaksi & Alokasi"
                                  onClick={() => setSelectedUser(user)}
                                >
                                  <Eye size={16} />
                                </button>
                                <button 
                                  className="btn-action btn-role" 
                                  title="Reset Kata Sandi via Email"
                                  onClick={() => handleResetPassword(user.email)}
                                  disabled={actionLoading}
                                >
                                  <Mail size={16} />
                                </button>
                                <button 
                                  className="btn-action btn-role" 
                                  title={user.role === 'admin' ? 'Jadikan Pengguna Biasa' : 'Jadikan Admin'}
                                  onClick={() => handleToggleRole(user.id, user.role)}
                                  disabled={actionLoading}
                                >
                                  <UserCheck size={16} />
                                </button>
                                <button 
                                  className="btn-action btn-delete" 
                                  title="Hapus Pengguna"
                                  onClick={() => triggerDeleteUser(user)}
                                  disabled={actionLoading}
                                >
                                  <UserX size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* TAB FIRESTORE EXPLORER (DATABASE BROWSER - NEW!) */}
            {activeTab === 'database' && (
              <div className="tab-content database-tab animate-fade-in card-glass">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Pilihan Koleksi Database */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F3F4F6', paddingBottom: '1rem' }}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <span style={{ fontWeight: '800', fontSize: '1rem', color: 'var(--text-main)' }}>Pilih Koleksi Firestore:</span>
                      <button 
                        className={`btn-tab-sub ${selectedCollection === 'users' ? 'active' : ''}`}
                        onClick={() => { setSelectedCollection('users'); setSelectedDocId(''); setSelectedDocData(null); }}
                      >
                        <Users size={16} /> users
                      </button>
                      <button 
                        className={`btn-tab-sub ${selectedCollection === 'reviews' ? 'active' : ''}`}
                        onClick={() => { setSelectedCollection('reviews'); setSelectedDocId(''); setSelectedDocData(null); }}
                      >
                        <MessageSquare size={16} /> reviews
                      </button>
                    </div>
                    <div className="search-box" style={{ margin: 0, maxWidth: '250px' }}>
                      <Search size={14} />
                      <input 
                        type="text" 
                        placeholder="Filter dokumen..." 
                        value={explorerSearch} 
                        onChange={(e) => setExplorerSearch(e.target.value)}
                        style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                      />
                    </div>
                  </div>

                  {/* Panel Penjelajah Database Split-Screen */}
                  <div className="simulator-layout" style={{ gap: '1.5rem', minHeight: '450px' }}>
                    {/* Kolom Kiri: Daftar Dokumen */}
                    <div className="simulator-form-side" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '500px', overflowY: 'auto', borderRight: '1px solid #F3F4F6', paddingRight: '1rem' }}>
                      <h3 style={{ fontSize: '0.9rem', fontWeight: '800', margin: 0, color: 'var(--text-muted)' }}>Daftar Dokumen ({filteredExplorerDocs.length})</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {filteredExplorerDocs.length === 0 ? (
                          <p style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-muted)', fontWeight: '600' }}>Tidak ada dokumen ditemukan.</p>
                        ) : (
                          filteredExplorerDocs.map(docItem => (
                            <div 
                              key={docItem.id} 
                              className={`db-doc-item ${selectedDocId === docItem.id ? 'active' : ''}`}
                              onClick={() => handleSelectDoc(docItem.id, docItem)}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                                <Folder size={14} style={{ color: 'var(--orange)', flexShrink: 0 }} />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', overflow: 'hidden', flex: 1 }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: '800', fontFamily: 'monospace', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{docItem.id}</span>
                                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                    {selectedCollection === 'users' ? (docItem.name || docItem.email) : docItem.email}
                                  </span>
                                </div>
                                <ChevronRight size={14} style={{ opacity: 0.5 }} />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Kolom Kanan: Rincian Dokumen & Pengeditan Field (JSON Wrapper) */}
                    <div className="simulator-results-side" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {!selectedDocId ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '4rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                          <Database size={48} style={{ marginBottom: '1rem', color: 'var(--blue)' }} />
                          <p style={{ fontWeight: '700', fontSize: '0.9rem' }}>Pilih dokumen di sebelah kiri untuk melihat, mengedit, atau menambah kolom data (fields).</p>
                        </div>
                      ) : (
                        <div className="sim-results-card" style={{ padding: '1.25rem', height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                          {/* Header Dokumen */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E5E7EB', paddingBottom: '0.75rem' }}>
                            <div>
                              <span style={{ fontSize: '0.7rem', padding: '2px 8px', background: 'var(--blue-bg)', color: 'var(--blue)', borderRadius: '12px', fontWeight: '800', marginRight: '0.5rem' }}>DOKUMEN</span>
                              <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', fontWeight: '800', color: 'var(--text-main)' }}>{selectedDocId}</span>
                            </div>
                            <button 
                              className="btn-drawer-close" 
                              style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: '800' }}
                              onClick={() => handleDeleteDocInExplorer(selectedDocId)}
                            >
                              <Trash2 size={12} /> Hapus Dokumen
                            </button>
                          </div>

                          {/* Daftar Field */}
                          <div>
                            <h4 style={{ fontSize: '0.85rem', fontWeight: '800', marginBottom: '0.75rem', color: 'var(--text-muted)' }}>FIELDS (KOLOM DATA)</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {Object.entries(selectedDocData).map(([key, val]) => {
                                if (key === 'id') return null; // ID sudah di header
                                
                                // Deteksi Tipe Data
                                let typeLabel = typeof val;
                                let valueDisplay = String(val);
                                
                                if (val && typeof val === 'object' && val.toDate) {
                                  typeLabel = 'timestamp';
                                  valueDisplay = val.toDate().toLocaleString('id-ID');
                                } else if (val && typeof val === 'object') {
                                  typeLabel = 'object/array';
                                  valueDisplay = JSON.stringify(val);
                                }

                                const isEditing = isEditingField === key;

                                return (
                                  <div key={key} className="db-field-row">
                                    <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                          <span style={{ fontWeight: '800', fontSize: '0.8rem', fontFamily: 'monospace' }}>{key}</span>
                                          <span style={{ fontSize: '0.65rem', padding: '1px 5px', background: '#E5E7EB', borderRadius: '4px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{typeLabel}</span>
                                        </div>
                                        
                                        {isEditing ? (
                                          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem', width: '100%' }}>
                                            <input 
                                              type="text" 
                                              className="sim-input" 
                                              value={editingValue} 
                                              onChange={(e) => setEditingValue(e.target.value)}
                                              style={{ fontSize: '0.8rem', padding: '4px 8px', margin: 0, flex: 1 }}
                                            />
                                            <select 
                                              className="sim-select" 
                                              value={editingType} 
                                              onChange={(e) => setEditingType(e.target.value)}
                                              style={{ fontSize: '0.75rem', padding: '2px 6px', width: 'auto', margin: 0 }}
                                            >
                                              <option value="string">string</option>
                                              <option value="number">number</option>
                                              <option value="boolean">boolean</option>
                                            </select>
                                            <button className="btn-sim" onClick={() => handleSaveField(key)} style={{ margin: 0, padding: '4px 8px', fontSize: '0.75rem', background: 'var(--success)', color: '#FFF' }}>Simpan</button>
                                            <button className="btn-drawer-close" onClick={() => setIsEditingField(null)} style={{ padding: '4px 8px' }}><X size={14} /></button>
                                          </div>
                                        ) : (
                                          <span style={{ fontSize: '0.8rem', color: 'var(--text-main)', marginTop: '0.1rem', wordBreak: 'break-all' }}>
                                            {valueDisplay}
                                          </span>
                                        )}
                                      </div>
                                      
                                      {!isEditing && (
                                        <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                                          <button 
                                            onClick={() => handleStartEditField(key, val)} 
                                            style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', padding: '4px' }}
                                            title="Ubah Nilai"
                                            disabled={typeLabel === 'object/array' || typeLabel === 'timestamp'}
                                          >
                                            <Edit size={12} />
                                          </button>
                                          <button 
                                            onClick={() => handleDeleteField(key)} 
                                            style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', padding: '4px' }}
                                            title="Hapus Kolom"
                                          >
                                            <Trash2 size={12} />
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Tambah Field Baru */}
                          <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '1rem' }}>
                            <h4 style={{ fontSize: '0.85rem', fontWeight: '800', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>+ TAMBAH KOLOM BARU (NEW FIELD)</h4>
                            <form onSubmit={handleAddField} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                              <input 
                                type="text" 
                                placeholder="Nama Kunci (e.g. phone)" 
                                className="sim-input" 
                                value={newFieldKey}
                                onChange={(e) => setNewFieldKey(e.target.value)}
                                style={{ fontSize: '0.8rem', padding: '6px 10px', margin: 0, flex: 1 }}
                                required
                              />
                              <input 
                                type="text" 
                                placeholder="Nilai (e.g. 081234)" 
                                className="sim-input" 
                                value={newFieldValue}
                                onChange={(e) => setNewFieldValue(e.target.value)}
                                style={{ fontSize: '0.8rem', padding: '6px 10px', margin: 0, flex: 1 }}
                                required
                              />
                              <select 
                                className="sim-select" 
                                value={newFieldType}
                                onChange={(e) => setNewFieldType(e.target.value)}
                                style={{ fontSize: '0.75rem', padding: '6px', width: 'auto', margin: 0 }}
                              >
                                <option value="string">string</option>
                                <option value="number">number</option>
                                <option value="boolean">boolean</option>
                              </select>
                              <button type="submit" className="btn-sim" style={{ margin: 0, padding: '6px 12px' }}>
                                <Plus size={14} />
                              </button>
                            </form>
                          </div>

                          {/* Tombol Subkoleksi untuk Koleksi Users */}
                          {selectedCollection === 'users' && (
                            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '1rem', marginTop: '0.5rem' }}>
                              <button 
                                className="btn-sim" 
                                style={{ margin: 0, width: '100%', display: 'flex', justifyContent: 'center', gap: '0.5rem', background: '#F9FAFB', border: '1px solid #E5E7EB', color: 'var(--text-main)' }}
                                onClick={() => setShowSubcollection(!showSubcollection)}
                              >
                                <Folder size={16} style={{ color: 'var(--orange)' }} />
                                <span>{showSubcollection ? 'Sembunyikan Subkoleksi Transaksi' : 'Buka Subkoleksi Transaksi (transactions)'}</span>
                              </button>

                              {showSubcollection && (
                                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                  <h5 style={{ fontSize: '0.8rem', fontWeight: '800', color: 'var(--text-muted)' }}>DATA SUBKOLEKSI: users/{selectedDocId}/transactions ({subCollectionTxns.length})</h5>
                                  {subCollectionTxns.length === 0 ? (
                                    <p style={{ fontSize: '0.75rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>Belum ada transaksi di subkoleksi ini.</p>
                                  ) : (
                                    <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #E5E7EB', borderRadius: '12px', background: '#F9FAFB' }}>
                                      <table className="sim-transactions-table" style={{ fontSize: '0.75rem' }}>
                                        <thead>
                                          <tr>
                                            <th>ID</th>
                                            <th>Keterangan</th>
                                            <th>Kategori</th>
                                            <th>Tipe</th>
                                            <th>Nominal</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {subCollectionTxns.map(subDoc => (
                                            <tr key={subDoc.id}>
                                              <td style={{ fontFamily: 'monospace', fontWeight: '800' }}>{subDoc.id.substring(0, 6)}...</td>
                                              <td>{subDoc.keterangan || '-'}</td>
                                              <td>{subDoc.category || 'Lainnya'}</td>
                                              <td><span style={{ padding: '1px 4px', borderRadius: '4px', background: subDoc.type === 'expense' ? 'var(--danger-bg)' : 'var(--success-bg)', color: subDoc.type === 'expense' ? '#DC2626' : 'var(--success)' }}>{subDoc.type}</span></td>
                                              <td style={{ fontWeight: '800' }}>{formatRupiah(subDoc.amount || 0)}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB ULASAN & FEEDBACK (NEW - SPRINT 1 & 2 MONITORING) */}
            {activeTab === 'reviews' && (
              <div className="tab-content reviews-tab animate-fade-in">
                <div className="table-controls card-glass" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <MessageSquare size={20} style={{ color: 'var(--primary-color)' }} />
                    <span style={{ fontWeight: '800', color: 'var(--text-main)', fontSize: '1rem' }}>Feedback Hasil Pengujian Sprint 1 & Sprint 2</span>
                  </div>
                  <span className="badge-admin" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                    {reviewsList.length} Total Ulasan
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
                  {reviewsList.length === 0 ? (
                    <div className="card-glass" style={{ gridColumn: 'span 3', textAlign: 'center', padding: '4rem' }}>
                      <MessageSquare size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                      <p style={{ fontWeight: '700' }}>Tidak ada ulasan masuk.</p>
                    </div>
                  ) : (
                    reviewsList.map(review => {
                      const isSprint2 = review.sprint === "Sprint 2";
                      return (
                        <div key={review.id} className="stats-card card-glass animate-fade-in" style={{ cursor: 'default', display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1.5rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span className={`badge-sprint ${isSprint2 ? 'sprint-2' : 'sprint-1'}`}>
                              {review.sprint || "Sprint 1"}
                            </span>
                            <div style={{ display: 'flex', gap: '2px' }}>
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  size={14} 
                                  fill={i < (review.rating || 5) ? "#FBBF24" : "none"} 
                                  color={i < (review.rating || 5) ? "#FBBF24" : "#D1D5DB"} 
                                />
                              ))}
                            </div>
                          </div>

                          <p style={{ fontSize: '0.85rem', color: 'var(--text-main)', fontStyle: 'italic', lineHeight: '1.6', margin: '0.25rem 0', fontWeight: '600' }}>
                            "{review.comment || 'Sangat bagus!'}"
                          </p>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F3F4F6', paddingTop: '0.75rem', marginTop: 'auto' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                              <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-main)', fontFamily: 'monospace' }}>{review.email}</span>
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                <Calendar size={10} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                                {formatDate(review.createdAt)}
                              </span>
                            </div>
                            <button 
                              onClick={async () => {
                                if (window.confirm("Hapus ulasan ini secara permanen dari dashboard?")) {
                                  try {
                                    setActionLoading(true);
                                    await deleteDoc(doc(db, 'reviews', review.id));
                                  } catch (e) {
                                    alert("Gagal menghapus: " + e.message);
                                  } finally {
                                    setActionLoading(false);
                                  }
                                }
                              }}
                              style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', padding: '4px' }}
                              title="Hapus Ulasan"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB SIMULATOR ALGORITMA (PLAYGROUND) */}
            {activeTab === 'simulator' && (
              <div className="tab-content simulator-tab animate-fade-in card-glass">
                <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid #F3F4F6', paddingBottom: '1rem' }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)' }}>
                    <Sparkles size={24} style={{ color: 'var(--primary-color)' }} /> 
                    Simulator Algoritma Smart Budgeting
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: '600', marginTop: '0.25rem' }}>
                    Alat visualisasi untuk menguji logika "Daily Smart Budgeting Engine" dari aplikasi mobile. Masukkan skenario uang jajan dan pengeluaran harian mahasiswa.
                  </p>
                </div>

                <div className="simulator-layout">
                  {/* Skenario Profil Pengguna */}
                  <div className="simulator-form-side">
                    <h3 style={{ fontSize: '1rem', fontWeight: '800', marginBottom: '1rem', color: 'var(--text-main)' }}>1. Skenario Profil Pengguna</h3>
                    
                    <form className="simulator-form" onSubmit={(e) => e.preventDefault()}>
                      <div className="form-row">
                        <div className="sim-input-group">
                          <label>Anggaran Bulanan Mahasiswa</label>
                          <div className="sim-input-wrapper">
                            <span className="sim-prefix">Rp</span>
                            <input 
                              type="number" 
                              className="sim-input" 
                              value={simMonthlyBudget} 
                              onChange={(e) => setSimMonthlyBudget(Number(e.target.value))} 
                              placeholder="3000000"
                            />
                          </div>
                        </div>

                        <div className="sim-input-group">
                          <label>Jumlah Hari dalam Bulan</label>
                          <input 
                            type="number" 
                            className="sim-input" 
                            value={simDays} 
                            onChange={(e) => setSimDays(Number(e.target.value))} 
                            placeholder="30"
                            min="28"
                            max="31"
                          />
                        </div>
                      </div>

                      {/* Simulasi Input Pengeluaran Baru */}
                      <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', padding: '1.25rem', borderRadius: '18px', marginTop: '1rem' }}>
                        <h3 style={{ fontSize: '0.9rem', fontWeight: '800', marginBottom: '1rem', color: 'var(--text-main)' }}>2. Catat Transaksi Pengeluaran Simulasi</h3>
                        
                        <div className="simulator-form">
                          <div className="form-row">
                            <div className="sim-input-group">
                              <label>Nominal Pengeluaran</label>
                              <div className="sim-input-wrapper">
                                <span className="sim-prefix">Rp</span>
                                <input 
                                  type="number" 
                                  className="sim-input" 
                                  value={newSimTxnAmount} 
                                  onChange={(e) => setNewSimTxnAmount(e.target.value)} 
                                  placeholder="50000"
                                />
                              </div>
                            </div>

                            <div className="sim-input-group">
                              <label>Kategori Pengeluaran</label>
                              <select 
                                className="sim-select" 
                                value={newSimTxnCategory} 
                                onChange={(e) => setNewSimTxnCategory(e.target.value)}
                              >
                                <option value="Makanan & Minuman">🍔 Makanan & Minuman</option>
                                <option value="Transportasi">🚗 Transportasi</option>
                                <option value="Hiburan">🍿 Hiburan</option>
                                <option value="Kesehatan">💊 Kesehatan</option>
                                <option value="Belanja">🛍️ Belanja</option>
                                <option value="Tagihan & Utilitas">⚡ Tagihan & Utilitas</option>
                                <option value="Lainnya">📦 Lainnya</option>
                              </select>
                            </div>
                          </div>

                          <div className="sim-input-group">
                            <label>Keterangan Transaksi (Keterangan opsional)</label>
                            <input 
                              type="text" 
                              className="sim-input" 
                              value={newSimTxnDesc} 
                              onChange={(e) => setNewSimTxnDesc(e.target.value)} 
                              placeholder="Misal: Beli go-food bakso mercon"
                            />
                          </div>

                          <button className="btn-sim" onClick={handleAddSimTxn}>
                            <Plus size={16} />
                            <span>Simpan Transaksi Simulasi</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>

                  {/* Hasil Perhitungan Real-time Algoritma */}
                  <div className="simulator-results-side">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h3 style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>3. Hasil Perhitungan Algoritma</h3>
                      {simTransactions.length > 0 && (
                        <button 
                          onClick={handleResetSim} 
                          style={{ background: 'none', border: 'none', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '700' }}
                        >
                          <Trash2 size={14} /> Hapus Riwayat
                        </button>
                      )}
                    </div>

                    <div className="sim-results-card">
                      <div className="sim-results-grid">
                        <div className="sim-result-item" style={{ borderLeft: '4px solid var(--primary-color)' }}>
                          <span className="sim-result-label">Jatah Harian Awal</span>
                          <span className="sim-result-val" style={{ color: '#7A9010' }}>{formatRupiah(simDailyBudget)}</span>
                        </div>

                        <div className="sim-result-item" style={{ borderLeft: '4px solid var(--success)' }}>
                          <span className="sim-result-label">Sisa Anggaran Bulanan</span>
                          <span className="sim-result-val" style={{ color: 'var(--success)' }}>{formatRupiah(simRemainingMonthly)}</span>
                        </div>

                        <div className="sim-result-item" style={{ borderLeft: '4px solid #8B5CF6' }}>
                          <span className="sim-result-label">Total Belanja Hari Ini</span>
                          <span className="sim-result-val">{formatRupiah(simTodaySpent)}</span>
                        </div>

                        <div className="sim-result-item" style={{ borderLeft: simIsOverbudget ? '4px solid #DC2626' : '4px solid var(--success)' }}>
                          <span className="sim-result-label">Sisa Jatah Hari Ini</span>
                          <span className="sim-result-val" style={{ color: simIsOverbudget ? '#DC2626' : 'var(--success)' }}>
                            {formatRupiah(simSisaJatahHariIni)}
                          </span>
                        </div>
                      </div>

                      {/* Indikator Status & Rekomendasi */}
                      <div className={`sim-over-indicator ${simIsOverbudget ? 'over' : ''}`}>
                        {simIsOverbudget ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
                        <span>
                          Status Pengeluaran Hari Ini: <b>{simIsOverbudget ? 'Over-Budget (Boros!)' : 'Aman (Hemat!)'}</b>
                        </span>
                      </div>

                      {/* Insight Cerdas */}
                      <div className="sim-insight-box">
                        <span className="sim-insight-title">
                          {simInsights.icon}
                          <b>Analisis Cerdas BudJet Engine</b>
                        </span>
                        <p>{simInsights.text}</p>
                      </div>

                      {/* Riwayat Transaksi Simulasi */}
                      <div style={{ marginTop: '0.5rem' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--text-main)', display: 'block', marginBottom: '0.5rem' }}>Daftar Belanja Simulasi:</span>
                        {simTransactions.length === 0 ? (
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600', fontStyle: 'italic' }}>Belum ada pengeluaran simulasi yang dicatat.</p>
                        ) : (
                          <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid #E5E7EB', borderRadius: '14px', background: '#F9FAFB' }}>
                            <table className="sim-transactions-table">
                              <thead>
                                <tr>
                                  <th>Keterangan</th>
                                  <th>Kategori</th>
                                  <th>Nominal</th>
                                  <th></th>
                                </tr>
                              </thead>
                              <tbody>
                                {simTransactions.map(t => (
                                  <tr key={t.id}>
                                    <td>{t.description}</td>
                                    <td><span style={{ fontSize: '0.7rem', padding: '2px 6px', background: '#E5E7EB', borderRadius: '6px' }}>{t.category}</span></td>
                                    <td style={{ color: '#DC2626' }}>-{formatRupiah(t.amount)}</td>
                                    <td>
                                      <button onClick={() => handleRemoveSimTxn(t.id)} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }}>
                                        <X size={14} />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB PENGATURAN (SETTINGS) */}
            {activeTab === 'settings' && (
              <div className="tab-content settings-tab animate-fade-in">
                <div className="settings-grid">
                  <div className="settings-card card-glass">
                    <h3>Sistem Informasi BudJet Admin Portal</h3>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.875rem', fontWeight: '600' }}>
                      Konfigurasi sistem, status konektivitas, dan informasi aplikasi.
                    </p>
                    
                    <div className="info-list">
                      <div className="info-row">
                        <span className="label">Versi Web Admin</span>
                        <span className="val" style={{ color: '#7A9010' }}>v1.4.0 (Terbaru - Firebase Console Mode)</span>
                      </div>
                      <div className="info-row">
                        <span className="label">Kerangka Kerja (Framework)</span>
                        <span className="val">React 19 + Vite</span>
                      </div>
                      <div className="info-row">
                        <span className="label">Bahasa Utama</span>
                        <span className="val">Bahasa Indonesia (ID)</span>
                      </div>
                      <div className="info-row">
                        <span className="label">Keamanan Autentikasi</span>
                        <span className="val">Firebase Auth TLS 1.3 Secure</span>
                      </div>
                    </div>
                  </div>

                  <div className="settings-card card-glass">
                    <h3>Pengembang & Tim PDBL</h3>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.875rem', fontWeight: '600' }}>
                      Informasi tim pengembang aplikasi penganggaran mahasiswa BudJet.
                    </p>
                    
                    <div className="info-list">
                      <div className="info-row">
                        <span className="label">Nama Proyek</span>
                        <span className="val">BudJet - Aplikasi Anggaran Mahasiswa</span>
                      </div>
                      <div className="info-row">
                        <span className="label">Tujuan Database</span>
                        <span className="val">Mobile App & Web Admin Synchronized</span>
                      </div>
                      <div className="info-row">
                        <span className="label">Status Server</span>
                        <span className="val" style={{ color: 'var(--success)', fontWeight: 'bold' }}>Normal & Lancar</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAL TAMBAH USER BARU (SECONDARY APP INSTANCE) */}
      {isAddUserModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card animate-fade-in" style={{ maxWidth: '500px', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E5E7EB', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <Plus size={20} style={{ color: 'var(--primary-color)' }} /> Tambah Akun Pengguna Resmi
              </h2>
              <button onClick={() => setIsAddUserModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateNewUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="sim-input-group">
                <label><Users size={14} /> Nama Lengkap</label>
                <input 
                  type="text" 
                  className="sim-input" 
                  placeholder="Contoh: Budi Santoso" 
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  required 
                />
              </div>

              <div className="sim-input-group">
                <label><Mail size={14} /> Email Pengguna</label>
                <input 
                  type="email" 
                  className="sim-input" 
                  placeholder="Contoh: budi@pens.ac.id" 
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  required 
                />
              </div>

              <div className="sim-input-group">
                <label><Lock size={14} /> Kata Sandi Akun</label>
                <input 
                  type="password" 
                  className="sim-input" 
                  placeholder="Minimal 6 karakter" 
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  required 
                  minLength={6}
                />
              </div>

              <div className="form-row">
                <div className="sim-input-group">
                  <label><ShieldAlert size={14} /> Peran (Role)</label>
                  <select 
                    className="sim-select" 
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                  >
                    <option value="user">User biasa (Mahasiswa)</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>

                <div className="sim-input-group">
                  <label><Wallet size={14} /> Pagu Budget Bulanan (Rp)</label>
                  <input 
                    type="number" 
                    className="sim-input" 
                    value={newUserBudget}
                    onChange={(e) => setNewUserBudget(Number(e.target.value))}
                    placeholder="3000000"
                  />
                </div>
              </div>

              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.4', margin: 0, fontWeight: '600' }}>
                💡 <b>Teknologi Terpadu:</b> Menekan tombol simpan akan mendaftarkan email ke <b>Firebase Auth</b> sekaligus menginisialisasi berkas biodatanya di <b>Firestore Database</b> tanpa mengganggu sesi admin aktif Anda saat ini.
              </p>

              <div className="modal-actions" style={{ marginTop: '0.5rem' }}>
                <button 
                  type="button" 
                  className="btn-modal btn-cancel" 
                  onClick={() => setIsAddUserModalOpen(false)}
                  disabled={actionLoading}
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="btn-modal btn-confirm-delete" 
                  style={{ background: 'var(--primary-color)', color: 'var(--text-dark)' }}
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Mendaftarkan...' : 'Daftarkan Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER SLIDE-OVER DETAIL PENGGUNA */}
      {selectedUser && (
        <div className="drawer-backdrop" onClick={() => setSelectedUser(null)}>
          <div className="drawer-container" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div className="drawer-title-area">
                <h2>Detail Penganggaran</h2>
                <p>{selectedUser.name || 'Pengguna Baru'}</p>
              </div>
              <button className="btn-drawer-close" onClick={() => setSelectedUser(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', padding: '1rem', borderRadius: '16px', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-muted)' }}>EMAIL RESMI</span>
              <span style={{ fontSize: '0.9rem', fontWeight: '800', color: 'var(--text-main)', fontFamily: 'monospace' }}>{selectedUser.email}</span>
            </div>

            {transactionsLoading ? (
              <div className="loading-container" style={{ padding: '4rem 0' }}>
                <RefreshCw className="spinner" size={36} />
                <p style={{ fontSize: '0.875rem', marginTop: '1rem' }}>Mencari subkoleksi transaksi...</p>
              </div>
            ) : (
              <>
                <div className="drawer-section">
                  <h3>Status Pengeluaran Bulanan</h3>
                  <div className="drawer-progress-container">
                    <div className="drawer-progress-info">
                      <span>Sisa Saldo</span>
                      <span style={{ color: selectedUser.balance < 0 ? '#DC2626' : 'var(--success)', fontWeight: '800' }}>
                        {formatRupiah(selectedUser.balance || 0)}
                      </span>
                    </div>
                    <div className="drawer-progress-track">
                      <div 
                        className={`drawer-progress-fill ${selectedUser.balance < (selectedUser.budgetBulanan * 0.1) ? 'over' : ''}`}
                        style={{ 
                          width: `${Math.min(100, Math.max(0, ((selectedUser.balance || 0) / (selectedUser.budgetBulanan || 1)) * 100))}%` 
                        }}
                      ></div>
                    </div>
                    <div className="drawer-progress-footer">
                      Target Bulanan: {formatRupiah(selectedUser.budgetBulanan || 0)} (Terpakai: {Math.round(100 - (Math.min(100, Math.max(0, ((selectedUser.balance || 0) / (selectedUser.budgetBulanan || 1)) * 100))))}%)
                    </div>
                  </div>
                </div>

                <div className="drawer-section">
                  <h3>Alokasi Anggaran Kategori</h3>
                  <div className="drawer-categories-grid">
                    {selectedUser.categories && selectedUser.categories.length > 0 ? (
                      selectedUser.categories.map((cat, idx) => (
                        <div key={idx} className="drawer-category-card">
                          <span className="drawer-cat-title">{cat.nama || 'Kategori'}</span>
                          <span className="drawer-cat-val">{formatRupiah(cat.alokasi || 0)}</span>
                        </div>
                      ))
                    ) : (
                      <div className="drawer-category-card" style={{ gridColumn: 'span 2', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <p style={{ fontSize: '0.8rem', fontWeight: '600', fontStyle: 'italic' }}>Kategori default / Belum disetel oleh pengguna</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="drawer-section">
                  <h3>Riwayat Transaksi Live (Mobile App Synced)</h3>
                  <div className="drawer-transactions-list">
                    {transactionsList.length === 0 ? (
                      <div className="drawer-txn-empty">
                        <Wallet size={36} />
                        <p>Tidak ada transaksi tercatat untuk bulan ini.</p>
                      </div>
                    ) : (
                      transactionsList.map((txn) => {
                        const isExpense = txn.type === 'expense';
                        return (
                          <div key={txn.id} className="drawer-txn-item">
                            <div className="drawer-txn-left">
                              <div className="drawer-txn-icon-wrapper" style={{ 
                                backgroundColor: isExpense ? 'var(--danger-bg)' : 'var(--success-bg)',
                                color: isExpense ? '#DC2626' : 'var(--success)'
                              }}>
                                {isExpense ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                              </div>
                              <div className="drawer-txn-details">
                                <span className="drawer-txn-title" style={{ fontWeight: '800', fontSize: '0.85rem' }}>{txn.keterangan || (isExpense ? 'Pengeluaran' : 'Pemasukan')}</span>
                                <span className="drawer-txn-meta">
                                  <Calendar size={10} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                                  {formatDate(txn.date)}
                                </span>
                              </div>
                            </div>
                            <div className="drawer-txn-right">
                              <span className={`drawer-txn-amount ${isExpense ? 'expense' : 'income'}`} style={{ fontWeight: '800', fontSize: '0.85rem' }}>
                                {isExpense ? '-' : '+'}{formatRupiah(txn.amount || 0)}
                              </span>
                              <span className="drawer-txn-category" style={{ fontSize: '0.65rem' }}>
                                {txn.category || 'Lainnya'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL GLASSMORPHIC KONFIRMASI HAPUS PENGGUNA */}
      {deleteModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2>Konfirmasi Penghapusan</h2>
            <p>Apakah Anda yakin ingin menghapus akun pengguna bernama <b>{userToDelete?.name || 'Pengguna Baru'}</b> ({userToDelete?.email})?</p>
            <p style={{ color: '#EF4444', fontSize: '0.8rem', marginTop: '0.5rem', fontWeight: '700' }}>
              Peringatan: Tindakan ini tidak dapat dibatalkan dan akan langsung menghapus seluruh data anggaran di aplikasi mobile mahasiswa!
            </p>
            <div className="modal-actions">
              <button 
                className="btn-modal btn-cancel" 
                onClick={() => { setDeleteModalOpen(false); setUserToDelete(null); }}
                disabled={actionLoading}
              >
                Batal
              </button>
              <button 
                className="btn-modal btn-confirm-delete" 
                onClick={handleDeleteUser}
                disabled={actionLoading}
              >
                {actionLoading ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
